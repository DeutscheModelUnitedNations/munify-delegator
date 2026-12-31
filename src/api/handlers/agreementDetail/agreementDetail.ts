import { validated } from '#api/services/argSchemas';
import {
	mutationField,
	implementObject,
	implementQuery,
	inputType,
	databaseEnum
} from '#api/rumble';
import {
	assertCanRecordPaper,
	assertCanSetAgreementDetail,
	registerAgreementDetailAbilities
} from './agreementDetailPermissions';
import {
	applyPaperReadings,
	knownReadings,
	paperReadingsSchema,
	setAgreementDetail
} from './agreementDetailService';

registerAgreementDetailAbilities();

implementObject({ table: 'agreementDetail' });
implementQuery({ table: 'agreementDetail' });

const agreementFieldEnum = databaseEnum('agreementField');
const agreementStateEnum = databaseEnum('agreementState');

/** A field read off a page; `field` is any the printed codes name, known to this version or not. */
export const PaperReadingInput = inputType('PaperReadingInput', {
	fields: { field: 'String', state: agreementStateEnum }
});

mutationField('recordPaperReadings', {
	description:
		"Takes in what the pages of a person's application documents say, as read off them (participant care): the details of what they agreed to, and the postal statuses those make. `confirm`: a person looked at it, so a choice may replace the stored one; otherwise nothing stored is taken back. A detail set by hand always stays. Answers whether a status changed. Somebody without a part in the conference answers NOT_FOUND.",
	type: 'Boolean',
	args: { conferenceId: 'ID', userId: 'ID', readings: [PaperReadingInput], confirm: 'Boolean' },
	resolve: async ({ args: sent, context: ctx }) => {
		const { conferenceId, userId, readings, confirm } = validated({
			args: sent,
			each: { readings: paperReadingsSchema }
		});
		const { participantId } = await assertCanRecordPaper({ ctx, conferenceId, userId });
		const { change } = await applyPaperReadings({
			participantId,
			readings: knownReadings(readings),
			confirm
		});
		return Object.keys(change).length > 0;
	}
});

mutationField('setAgreementDetail', {
	description:
		'Sets one detail of what a person agreed to on paper by hand (participant care); scans leave it alone from then on. `null` takes it back, so scans fill it in again. The postal statuses stay as they are.',
	type: 'Boolean',
	args: {
		conferenceParticipantId: 'ID',
		field: agreementFieldEnum,
		state: { type: agreementStateEnum, nullable: true }
	},
	resolve: async ({ args: { conferenceParticipantId, field, state }, context: ctx }) => {
		await assertCanSetAgreementDetail({ ctx, conferenceParticipantId });
		await setAgreementDetail({
			participantId: conferenceParticipantId,
			field,
			state: state ?? null
		});
		return true;
	}
});
