import { z } from 'zod';
import { object, query, schemaBuilder } from '#api/rumble';
import { KIOSK_PATH, KIOSK_PIN_PATTERN } from '#lib/kiosk/kiosk';
import { m } from '#lib/paraglide/messages';
import {
	assertCanEndKiosk,
	assertCanStartKiosk,
	assertKioskDevice,
	assertOpenKioskDevice,
	registerKioskSessionAbilities
} from './kioskSessionPermissions';
import { endKioskSession, startKioskSession, touchKioskSession } from './kioskSessionService';
import { kioskToken } from './kioskToken';

registerKioskSessionAbilities();

object({ table: 'kioskSession' });
query({ table: 'kioskSession' });

interface KioskStart {
	sessionId: string;
	claimUrl: string;
	claimExpiresAt: Date;
}

const KioskStartRef = schemaBuilder.objectRef<KioskStart>('KioskStart').implement({
	description: 'A kiosk session just started, with the link that opens it on a device.',
	fields: (t) => ({
		sessionId: t.exposeID('sessionId'),
		claimUrl: t.exposeString('claimUrl', {
			description:
				'Opens the session on the device that follows it (the QR code), once and until `claimExpiresAt`. Secret: whoever follows it first gets the device acting as the person. Answered only now, never again.'
		}),
		claimExpiresAt: t.field({
			type: 'DateTime',
			resolve: (start) => start.claimExpiresAt
		})
	})
});

const kioskStateEnum = schemaBuilder.enumType('KioskState', {
	values: ['WAITING', 'EXPIRED', 'OPEN', 'ENDED'] as const
});

type KioskDeviceInfo = NonNullable<ReturnType<typeof assertKioskDevice>>;

const KioskDeviceRef = schemaBuilder.objectRef<KioskDeviceInfo>('KioskDevice').implement({
	description: 'The kiosk session of the device asking.',
	fields: (t) => ({
		sessionId: t.exposeID('sessionId'),
		state: t.field({ type: kioskStateEnum, resolve: (device) => device.state }),
		conferenceId: t.exposeID('conferenceId'),
		userId: t.exposeID('userId', {
			description: 'The person the device was handed to, whose documents it shows.'
		}),
		hasPin: t.exposeBoolean('hasPin', {
			description: 'Leaving kiosk mode on this device takes the PIN it was started with.'
		})
	})
});

const startSchema = z.looseObject({
	pin: z
		.string()
		.regex(KIOSK_PIN_PATTERN, { error: () => m.kioskPinInvalid() })
		.nullish()
});

schemaBuilder.queryFields((t) => ({
	kioskDevice: t.field({
		description:
			'The kiosk session of the device asking, also once it ended (the device then shows that it is to be handed back). FORBIDDEN for anything but a device in kiosk mode.',
		type: KioskDeviceRef,
		resolve: (_root, _args, ctx) => assertKioskDevice(ctx)
	})
}));

schemaBuilder.mutationFields((t) => ({
	startKioskSession: t.field({
		description:
			"Starts kiosk mode for a person of the conference: a device handed to them shows only their documents, acting as them, until it is ended. `pin` (4 to 6 digits) is for the team member's own device: leaving kiosk mode there takes it. Replaces a session of the person that runs. Participant care only (`manageParticipants`), on their own account (FORBIDDEN while impersonating, over MCP or in kiosk mode).",
		type: KioskStartRef,
		args: {
			conferenceId: t.arg.id({ required: true }),
			userId: t.arg.id({ required: true }),
			pin: t.arg.string()
		},
		validate: startSchema,
		resolve: async (_root, args, ctx) => {
			const { callerId, participantId } = await assertCanStartKiosk({
				ctx,
				conferenceId: String(args.conferenceId),
				userId: String(args.userId)
			});
			const session = await startKioskSession({
				participantId,
				startedById: callerId,
				pin: args.pin ?? undefined
			});
			const token = kioskToken({ kind: 'claim', sessionId: session.id });
			return {
				sessionId: session.id,
				claimUrl: new URL(`${KIOSK_PATH}/claim/${token}`, ctx.requestUrl().origin).href,
				claimExpiresAt: session.claimExpiresAt
			};
		}
	}),

	endKioskSession: t.boolean({
		description:
			'Ends a kiosk session from the team side: its device shows that it is to be handed back. False when it had already ended. Participant care of its conference only.',
		args: { id: t.arg.id({ required: true }) },
		resolve: async (_root, args, ctx) => {
			const callerId = await assertCanEndKiosk({ ctx, sessionId: String(args.id) });
			return endKioskSession({ sessionId: String(args.id), reason: 'STAFF', endedById: callerId });
		}
	}),

	kioskHeartbeat: t.boolean({
		description:
			'The device in kiosk mode is in use (someone touches it): keeps its session from ending for being idle. FORBIDDEN once it ended.',
		resolve: async (_root, _args, ctx) => {
			const device = assertOpenKioskDevice(ctx);
			await touchKioskSession({ sessionId: device.sessionId });
			return true;
		}
	}),

	finishKioskSession: t.boolean({
		description:
			'The person is done on the device in kiosk mode and hands it back: the session ends. FORBIDDEN for anything but a device in kiosk mode.',
		resolve: (_root, _args, ctx) => {
			const device = assertKioskDevice(ctx);
			return endKioskSession({ sessionId: device.sessionId, reason: 'DONE' });
		}
	})
}));
