import {
	mutationField,
	liveQueryField,
	implementObject,
	enumType,
	objectType,
	type ApiContext
} from '#api/rumble';
import { mcpTool } from '#api/mcp/mcpTool';
import type { GuideReader } from '#lib/guide/outline';
import { assertMayPreview, editorIdOf, guideReaderOf } from '../guidePage/guidePagePermissions';
import {
	assertCanEditGuideOutline,
	registerGuideOutlineAbilities
} from './guideOutlinePermissions';
import { publishOutline, restoreOutlineVersion } from './guideOutlineService';
import { guideFor, readerPage, titledSections } from './guideReaderService';

registerGuideOutlineAbilities();

const GuideOutlineRef = implementObject({ table: 'guideOutline' });
implementObject({ table: 'guideOutlineVersion' });

// --- Reading ----------------------------------------------------------------------------------

const previewAudienceEnum = enumType('GuidePreviewAudience', {
	description: 'Whose guide a preview shows.',
	values: ['EVERYTHING', 'DELEGATE', 'NON_STATE_ACTOR', 'CUSTOM_ROLE', 'SUPERVISOR'] as const
});

const GuideEntryView = objectType('GuideEntryView', {
	fields: {
		key: {
			type: 'String',
			description: 'Unique in the guide: a page shared by sections has one each.'
		},
		pageId: 'ID',
		title: 'String',
		indent: 'Int'
	}
});

const GuideSectionView = objectType('GuideSectionView', {
	fields: { key: 'String', title: 'String', entries: [GuideEntryView] }
});

const GuideView = objectType('GuideView', {
	description: "A reader's guide of a conference: their sidebar.",
	fields: {
		preview: { type: 'Boolean', description: 'A team preview: drafts or another reader.' },
		sections: [GuideSectionView]
	}
});

const GuideHeadingView = objectType('GuideHeadingView', {
	fields: {
		anchor: { type: 'String', description: "The heading's id in the page, for links into it." },
		level: 'Int',
		text: 'String'
	}
});

const GuideReaderPage = objectType('GuideReaderPage', {
	description: 'A page of the guide as its reader reads it.',
	fields: {
		pageId: 'ID',
		entryKey: 'String',
		title: 'String',
		sectionTitle: 'String',
		content: {
			type: 'JSON',
			description:
				'The text (TipTap JSON), placeholders filled in, files as download URLs, links to pages outside the guide as plain text.'
		},
		headings: [GuideHeadingView],
		previous: { type: GuideEntryView, nullable: true },
		next: { type: GuideEntryView, nullable: true },
		pdfUrl: { type: 'String', nullable: true, description: 'The committee text (agenda items).' },
		updatedAt: 'DateTime'
	}
});

type PreviewArgs = {
	previewAs?: 'EVERYTHING' | 'DELEGATE' | 'NON_STATE_ACTOR' | 'CUSTOM_ROLE' | 'SUPERVISOR' | null;
	committeeId?: string | null;
	roleId?: string | null;
	draft?: boolean | null;
};

/** The reader a preview stands for. */
function previewReader(args: PreviewArgs): GuideReader {
	switch (args.previewAs) {
		case 'DELEGATE':
			return { kind: 'delegate', committeeId: args.committeeId ?? null, nonStateActor: false };
		case 'NON_STATE_ACTOR':
			return { kind: 'delegate', committeeId: null, nonStateActor: true };
		case 'CUSTOM_ROLE':
			return { kind: 'singleParticipant', roleId: args.roleId ?? '' };
		case 'SUPERVISOR':
			return { kind: 'supervisor' };
		default:
			return { kind: 'everything' };
	}
}

/**
 * Whose guide the caller reads, and whether drafts: their own, or for the team a preview of
 * another reader's. Undefined while they may not read it.
 */
async function readerFor({
	ctx,
	conferenceId,
	args
}: {
	ctx: ApiContext;
	conferenceId: string;
	args: PreviewArgs;
}) {
	const access = await guideReaderOf({ ctx, conferenceId });
	const previewing = Boolean(args.previewAs || args.draft);
	if (previewing) assertMayPreview(access);
	if (!access) return undefined;
	return {
		reader: args.previewAs ? previewReader(args) : access.reader,
		draft: args.draft ?? false,
		preview: previewing
	};
}

/** The caller's guide (or the previewed one), undefined while they may not read it. */
async function readGuide({
	ctx,
	conferenceId,
	args
}: {
	ctx: ApiContext;
	conferenceId: string;
	args: PreviewArgs;
}) {
	const reading = await readerFor({ ctx, conferenceId, args });
	if (!reading) return undefined;
	return { preview: reading.preview, guide: await guideFor({ conferenceId, ...reading }) };
}

const previewArgs = {
	previewAs: {
		type: previewAudienceEnum,
		nullable: true,
		description: 'For the team: whose guide to show (with `committeeId` or `roleId`).'
	},
	committeeId: { type: 'ID', nullable: true },
	roleId: { type: 'ID', nullable: true },
	draft: {
		type: 'Boolean',
		nullable: true,
		description: 'For the team: the drafts of sidebar and pages instead of what is published.'
	}
} as const;

/** What a guide is read from. */
const GUIDE_TABLES = [
	'guideOutline',
	'guidePage',
	'guideOutlineVersion',
	'guidePageVersion',
	'conference'
] as const;

liveQueryField(GUIDE_TABLES)('myGuide', {
	description:
		"The caller's guide of a conference: the sections and pages of its published sidebar that are for them, as the only item. Empty while they may not read it: participants once the conference published its guide and released the roles, supervisors all of it then, the team always (with previews).",
	type: [GuideView],
	args: { conferenceId: 'ID', ...previewArgs },
	resolve: async ({ args, context: ctx }) => {
		const read = await readGuide({ ctx, conferenceId: args.conferenceId, args });
		return read ? [{ preview: read.preview, sections: titledSections(read.guide) }] : [];
	}
});

liveQueryField(GUIDE_TABLES)('guideReaderPage', {
	description:
		"One page of the caller's guide (`myGuide`), with the previous and next one; `entryKey` picks one of several places of a page shared by sections. Empty when the page is not in their guide.",
	type: [GuideReaderPage],
	args: {
		conferenceId: 'ID',
		pageId: 'ID',
		entryKey: { type: 'String', nullable: true },
		...previewArgs
	},
	resolve: async ({ args, context: ctx }) => {
		const read = await readGuide({ ctx, conferenceId: args.conferenceId, args });
		if (!read) return [];
		const page = await readerPage({
			guide: read.guide,
			pageId: args.pageId,
			entryKey: args.entryKey
		});
		return page ? [page] : [];
	}
});

liveQueryField(GUIDE_TABLES)('guideOutlineOf', {
	description:
		"A conference's guide sidebar: the draft and what is published (`#lib/guide/outline`). Empty before anybody wrote one. `editGuide` (project management, content lead) in the conference (FORBIDDEN otherwise).",
	type: [GuideOutlineRef],
	args: { conferenceId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanEditGuideOutline({ ctx, conferenceId: args.conferenceId });
		return ctx.guarded.guideOutline.findMany({ where: { conferenceId: args.conferenceId } });
	}
});

// --- Writing ----------------------------------------------------------------------------------

mutationField('publishGuideOutline', {
	description:
		"Publishes a conference's sidebar draft: its participants see these sections from now on (once the conference published its guide). Every page it names has to be published in the conference (CONFLICT, naming them, otherwise). `editGuide` in the conference (FORBIDDEN otherwise).",
	type: 'Boolean',
	args: { conferenceId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanEditGuideOutline({ ctx, conferenceId: args.conferenceId });
		await publishOutline({ conferenceId: args.conferenceId, editorId: editorIdOf(ctx) });
		return true;
	}
});

mcpTool({ mutation: 'publishGuideOutline', outward: true });

mutationField('restoreGuideOutlineVersion', {
	description:
		"Copies a published version of a conference's sidebar into its draft. `editGuide` in the conference (FORBIDDEN otherwise).",
	type: 'Boolean',
	args: { conferenceId: 'ID', versionId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanEditGuideOutline({ ctx, conferenceId: args.conferenceId });
		await restoreOutlineVersion({
			conferenceId: args.conferenceId,
			versionId: args.versionId,
			editorId: editorIdOf(ctx)
		});
		return true;
	}
});
