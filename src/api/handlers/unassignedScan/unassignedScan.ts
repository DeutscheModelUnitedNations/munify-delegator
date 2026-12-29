import { mutationField, liveQueryField, objectType, databaseEnum } from '#api/rumble';
import {
	assertCanDismissUnassignedScan,
	assertCanReadUnassignedScans
} from './unassignedScanPermissions';
import { dismissUnassignedScans, unassignedScansOf } from './unassignedScanService';

const unassignedScanReasonEnum = databaseEnum('unassignedScanReason');

const UnassignedScanRef = objectType('UnassignedScan', {
	description:
		"A page one of the caller's scanners delivered that could not be kept as anybody's scan.",
	fields: {
		id: 'ID',
		createdAt: { type: 'DateTime', description: 'When it was taken in.' },
		expiresAt: { type: 'DateTime', description: 'When it is removed.' },
		scanner: { type: 'String', description: 'What the scanner was called that delivered it.' },
		fileName: { type: 'String', description: 'The delivered file it is a page of.' },
		page: { type: 'Int', description: 'Which page of the file, from 1.' },
		reason: unassignedScanReasonEnum,
		conferenceTitle: {
			type: 'String',
			nullable: true,
			description: 'The conference its code names, where it names one the caller delivers into.'
		},
		mimeType: 'String',
		size: { type: 'Int', description: 'In bytes.' },
		url: { type: 'String', description: 'The page straight from the bucket.' }
	}
});

const MyUnassignedScansRef = objectType('MyUnassignedScans', {
	description: "The pages the caller's scanners delivered that came to nobody.",
	fields: {
		total: { type: 'Int', description: 'How many wait, also beyond those listed.' },
		scans: { type: [UnassignedScanRef], description: 'The latest first.' }
	}
});

liveQueryField(['unassignedScan'])('myUnassignedScans', {
	description:
		"The pages the caller's scanners delivered that could not be kept as anybody's scan (no code read, a code of another conference, a person not taking part, unreadable), so they see what went wrong. Each is removed after 30 days, or once dismissed.",
	type: MyUnassignedScansRef,
	resolve: async ({ context: ctx }) => {
		const { userId } = assertCanReadUnassignedScans(ctx);
		return unassignedScansOf(userId);
	}
});

mutationField('dismissUnassignedScan', {
	description:
		"Removes a page from the caller's queue of pages that came to nobody. NOT_FOUND unless it is in it.",
	type: 'Boolean',
	args: { id: 'ID' },
	resolve: async ({ args: { id }, context: ctx }) => {
		const { userId } = await assertCanDismissUnassignedScan({ ctx, id });
		await dismissUnassignedScans({ userId, ids: [id] });
		return true;
	}
});

mutationField('dismissAllUnassignedScans', {
	description: "Empties the caller's queue of pages that came to nobody; answers how many went.",
	type: 'Int',
	resolve: async ({ context: ctx }) => {
		const { userId } = assertCanReadUnassignedScans(ctx);
		return dismissUnassignedScans({ userId });
	}
});
