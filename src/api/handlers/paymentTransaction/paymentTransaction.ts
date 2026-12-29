import { validated, toDate } from '#api/services/argSchemas';
import { mutationField, implementObject, implementQuery, databaseEnum } from '#api/rumble';
import {
	assertCanActAsPayer,
	assertCanCreatePaymentTransaction,
	assertCanUpdatePaymentTransaction,
	registerPaymentTransactionAbilities
} from './paymentTransactionPermissions';
import {
	applyPaymentStatus,
	createPaymentTransaction,
	discardPaymentTransaction,
	paymentForSchema,
	receivePaymentFor,
	reportPaymentTransfer
} from './paymentTransactionService';
import { mcpTool } from '#api/mcp/mcpTool';

registerPaymentTransactionAbilities();

// a payment is looked up by its id, the reference transfers carry
const PaymentTransactionRef = implementObject({
	table: 'paymentTransaction',
	search: { columns: ['id'] }
});
implementQuery({ table: 'paymentTransaction' });
const administrativeStatusEnum = databaseEnum('administrativeStatus');
mutationField('createPaymentTransaction', {
	description:
		"Creates a payment reference paid by `userId` for the participants it covers, at the conference's fee per participant, or answers the one the payer already has for exactly these participants and this amount while its money has not arrived. Participant care makes one for anybody; everybody else only in their own name (FORBIDDEN otherwise) and for people they know in the conference: themselves, their delegation, the participants they supervise and the supervisors they share a student with. INVALID_INPUT when somebody named takes no part in the conference or the conference has no fee, CONFLICT when one of them has paid already.",
	type: PaymentTransactionRef,
	args: {
		conferenceId: 'ID',
		userId: { type: 'ID', description: 'The payer: the user transferring the money.' },
		paymentFor: {
			type: ['ID'],
			description:
				'The users this payment covers, at least one; the amount is the fee times their number.'
		}
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, each: { paymentFor: paymentForSchema } });
		const { payerParticipantId, coveredParticipantIds } = await assertCanCreatePaymentTransaction({
			ctx,
			args
		});

		const id = await createPaymentTransaction({
			conferenceId: args.conferenceId,
			payerParticipantId,
			paymentFor: coveredParticipantIds
		});

		return id;
	}
});

mutationField('updatePaymentTransaction', {
	description:
		"Sets a payment's status and carries it over to everybody the payment covers. Participant care only; NOT_FOUND for a payment the caller may not update.",
	type: PaymentTransactionRef,
	args: {
		id: 'ID',
		assignedStatus: {
			type: administrativeStatusEnum,
			description: 'The status everybody the payment covers gets.'
		},
		recievedAt: {
			type: 'DateTime',
			nullable: true,
			description: 'When the money arrived, stored with `DONE` only; left out keeps what is stored.'
		}
	},
	resolve: async ({ args, context: ctx }) => {
		const payment = await assertCanUpdatePaymentTransaction({ ctx, id: args.id });

		await applyPaymentStatus({
			payment,
			assignedStatus: args.assignedStatus,
			recievedAt: toDate(args.recievedAt)
		});

		return args.id;
	}
});

mcpTool({ mutation: 'updatePaymentTransaction', outward: true });

mutationField('receivePaymentFor', {
	description:
		"Marks only some of the people a payment covers paid, as when a transfer brought less than the payment's amount: `paidFor` become DONE, everybody else the payment covers PENDING, to pay with a new reference. Naming everybody is `updatePaymentTransaction` with DONE. Participant care only; NOT_FOUND for a payment the caller may not update, INVALID_INPUT for an empty selection or somebody the payment does not cover.",
	type: PaymentTransactionRef,
	args: {
		id: 'ID',
		paidFor: {
			type: ['ID'],
			description: 'The participant rows (`conferenceParticipant` ids) whose fee arrived.'
		},
		recievedAt: {
			type: 'DateTime',
			nullable: true,
			description:
				'When the money arrived, stored only when `paidFor` is everybody; left out keeps what is stored.'
		}
	},
	resolve: async ({ args, context: ctx }) => {
		const payment = await assertCanUpdatePaymentTransaction({ ctx, id: args.id });

		await receivePaymentFor({
			payment,
			paidFor: args.paidFor,
			recievedAt: toDate(args.recievedAt)
		});

		return args.id;
	}
});

mcpTool({ mutation: 'receivePaymentFor', outward: true });

mutationField('reportPaymentTransfer', {
	description:
		"The payer says they transferred the money (`reported: true`, kept as `transferReportedAt`) or takes that back (`false`). Only their word: nobody's payment status changes. FORBIDDEN for an AI assistant and while impersonating, NOT_FOUND for a payment the caller did not make, CONFLICT once its money arrived or it was discarded.",
	type: PaymentTransactionRef,
	args: { id: 'ID', reported: 'Boolean' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanActAsPayer({ ctx, id: args.id });
		await reportPaymentTransfer({ id: args.id, reported: args.reported });
		return args.id;
	}
});

mutationField('discardPaymentTransaction', {
	description:
		'The payer gives a reference up to start over with another selection (`discardedAt`). It is kept, so participant care can still match a transfer made with it, but `createPaymentTransaction` no longer answers it. FORBIDDEN for an AI assistant and while impersonating, NOT_FOUND for a payment the caller did not make, CONFLICT once its money arrived or it was discarded already.',
	type: PaymentTransactionRef,
	args: { id: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanActAsPayer({ ctx, id: args.id });
		await discardPaymentTransaction(args.id);
		return args.id;
	}
});
