import { enum_, schemaBuilder } from '#api/rumble';
import { unassignedScanPubsub } from '#api/pubsub';
import {
	assertCanDismissUnassignedScan,
	assertCanReadUnassignedScans
} from './unassignedScanPermissions';
import { dismissUnassignedScans, unassignedScansOf } from './unassignedScanService';

const unassignedScanReasonEnum = enum_({ tsName: 'unassignedScanReason' });

const UnassignedScanRef = schemaBuilder.simpleObject('UnassignedScan', {
	description:
		"A page one of the caller's scanners delivered that could not be kept as anybody's scan.",
	fields: (t) => ({
		id: t.id(),
		createdAt: t.field({ type: 'DateTime', description: 'When it was taken in.' }),
		expiresAt: t.field({ type: 'DateTime', description: 'When it is removed.' }),
		scanner: t.string({ description: 'What the scanner was called that delivered it.' }),
		fileName: t.string({ description: 'The delivered file it is a page of.' }),
		page: t.int({ description: 'Which page of the file, from 1.' }),
		reason: t.field({ type: unassignedScanReasonEnum }),
		conferenceTitle: t.string({
			nullable: true,
			description: 'The conference its code names, where it names one the caller delivers into.'
		}),
		mimeType: t.string(),
		size: t.int({ description: 'In bytes.' }),
		url: t.string({ description: 'The page straight from the bucket.' })
	})
});

const MyUnassignedScansRef = schemaBuilder.simpleObject('MyUnassignedScans', {
	description: "The pages the caller's scanners delivered that came to nobody.",
	fields: (t) => ({
		total: t.int({ description: 'How many wait, also beyond those listed.' }),
		scans: t.field({ type: [UnassignedScanRef], description: 'The latest first.' })
	})
});

schemaBuilder.queryFields((t) => ({
	myUnassignedScans: t.field({
		description:
			"The pages the caller's scanners delivered that could not be kept as anybody's scan (no code read, a code of another conference, a person not taking part, unreadable), so they see what went wrong. Each is removed after 30 days, or once dismissed.",
		type: MyUnassignedScansRef,
		smartSubscription: true,
		// they are no rows of their own
		subscribe: (instance) => {
			for (const action of ['created', 'removed', 'updated'] as const) {
				unassignedScanPubsub.registerOnInstance({ instance, action });
			}
		},
		resolve: async (_root, _args, ctx) => {
			const { userId } = assertCanReadUnassignedScans(ctx);
			return unassignedScansOf(userId);
		}
	})
}));

schemaBuilder.mutationFields((t) => ({
	dismissUnassignedScan: t.field({
		description:
			"Removes a page from the caller's queue of pages that came to nobody. NOT_FOUND unless it is in it.",
		type: 'Boolean',
		args: { id: t.arg.id({ required: true }) },
		resolve: async (_root, { id }, ctx) => {
			const { userId } = await assertCanDismissUnassignedScan({ ctx, id });
			await dismissUnassignedScans({ userId, ids: [id] });
			return true;
		}
	}),

	dismissAllUnassignedScans: t.field({
		description: "Empties the caller's queue of pages that came to nobody; answers how many went.",
		type: 'Int',
		resolve: async (_root, _args, ctx) => {
			const { userId } = assertCanReadUnassignedScans(ctx);
			return dismissUnassignedScans({ userId });
		}
	})
}));
