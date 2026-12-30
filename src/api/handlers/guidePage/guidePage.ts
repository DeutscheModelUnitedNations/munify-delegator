import { validated, toDate } from '#api/services/argSchemas';
import {
	queryField,
	mutationField,
	liveQueryField,
	implementObject,
	implementQuery,
	enumType,
	objectType
} from '#api/rumble';
import { db } from '#api/db/db';
import { mcpTool } from '#api/mcp/mcpTool';
import { apiError } from '#api/services/errors';
import { m } from '#lib/paraglide/messages';
import { downloadUrlOf } from '#api/handlers/storedFile/storedFileService';
import { GUIDE_SCOPE_KINDS, scopeKindOf } from '#lib/guide/scope';
import { parseGuideDocument } from '#lib/guide/document';
import { guideDocumentToMarkdown } from './guideMarkdown';
import {
	assertCanDeleteGuidePage,
	assertCanEditGuideOf,
	assertCanEditGuideOfAgendaItem,
	assertCanEditGuideOfCommittee,
	assertCanEditGuidePage,
	editorIdOf,
	registerGuidePageAbilities
} from './guidePagePermissions';
import {
	createGuidePage,
	deleteGuidePage,
	documentFrom,
	ensureOwnedGuidePage,
	guideContentSchema,
	guideFileUrls,
	guideMarkdownSchema,
	guidePageIdsReaching,
	guidePagePublishPreview,
	guideTitleSchema,
	publishGuidePage,
	restoreGuidePageVersion,
	setGuidePageScope,
	sidebarsNaming,
	updateGuidePageDraft
} from './guidePageService';
import { publishedCommitteeText, renderCommitteeText } from './committeeText';
import { assertCanReadAgendaItemCommitteeText } from '../committeeAgendaItem/committeeAgendaItemPermissions';
import { importGuideFile } from './guideFileImport';
import { GUIDE_IMPORT_HOSTS } from '$app/env/private';

registerGuidePageAbilities();

const scopeKindEnum = enumType('GuideScopeKind', {
	description:
		'Where a guide page is shared: EVERYWHERE (every conference of a series, every year), YEAR (every series, the year of the conference), SERIES (the series of the conference, every year) or CONFERENCE (only that one).',
	values: GUIDE_SCOPE_KINDS
});

const GuideMarkdown = objectType('GuideMarkdown', {
	description: 'A page text as Markdown, for assistants.',
	fields: {
		markdown: 'String',
		omittedBlocks: {
			type: ['String'],
			description:
				'The rich blocks Markdown has no syntax for (callout, toggle, button, embed), left out of `markdown`. Read `content` (TipTap JSON) to see them; writing Markdown over them needs `replaceRichBlocks`.'
		}
	}
});

const AgendaItemCommitteeText = objectType('AgendaItemCommitteeText', {
	description:
		"An agenda item's published committee text: the published version of its guide page, as Markdown.",
	fields: {
		pageId: 'ID',
		title: 'String',
		versionNumber: 'Int',
		publishedAt: 'DateTime',
		markdown: {
			type: 'String',
			description:
				"The text with the conference, committee and topics filled in. `{{Diskussionspunkte}}` stays: the points for discussion are the agenda item's `discussionPoints`."
		},
		omittedBlocks: {
			type: ['String'],
			description:
				'The rich blocks Markdown has no syntax for (callout, toggle, button, embed), left out of `markdown`.'
		},
		pdfUrl: {
			type: 'String',
			nullable: true,
			description: 'A short-lived download link of the committee text PDF rendered on publishing.'
		}
	}
});

const GuidePageRef = implementObject({
	table: 'guidePage',
	search: { columns: ['title'] },
	fields: (t) => ({
		scope: t.field({
			description: "The draft's scope.",
			type: scopeKindEnum,
			resolve: ({ parent: page }) => scopeKindOf(page)
		}),
		publishedScope: t.field({
			description: 'The scope of what is published; null while nothing is.',
			type: scopeKindEnum,
			nullable: true,
			resolve: ({ parent: page }) =>
				page.publishedVersionId
					? scopeKindOf({
							seriesId: page.publishedSeriesId,
							year: page.publishedYear,
							conferenceId: page.publishedConferenceId
						})
					: null
		}),
		draftMarkdown: t.field({
			description: 'The draft as Markdown.',
			type: GuideMarkdown,
			resolve: ({ parent: page }) => guideDocumentToMarkdown(parseGuideDocument(page.content))
		}),
		usedInSidebars: t.field({
			type: ['String'],
			description: 'The conferences (titles) whose published sidebar names the page.',
			resolve: ({ parent: page }) => sidebarsNaming(page.id)
		})
	})
});

implementObject({
	table: 'guidePageVersion',
	fields: (t) => ({
		markdown: t.field({
			description: 'The version as Markdown.',
			type: GuideMarkdown,
			resolve: ({ parent: version }) => guideDocumentToMarkdown(parseGuideDocument(version.content))
		}),
		scope: t.field({
			type: scopeKindEnum,
			resolve: ({ parent: version }) => scopeKindOf(version)
		}),
		pdfUrl: t.field({
			type: 'String',
			nullable: true,
			description: 'The committee text rendered from this version (agenda item pages).',
			resolve: ({ parent: version }) => downloadUrlOf(version.pdfFileId)
		})
	})
});

implementQuery({ table: 'guidePage' });
// which files a page names: bookkeeping, read by system admins only
implementObject({ table: 'guidePageFile' });
const ConferenceTitle = objectType('GuideConferenceTitle', {
	fields: { id: 'ID', title: 'String' }
});

const GuidePublishPreview = objectType('GuidePagePublishPreview', {
	description: 'What publishing a page would do.',
	fields: {
		scope: scopeKindEnum,
		reaches: {
			type: [ConferenceTitle],
			description: 'The conferences the page reaches once published.'
		},
		stopsReaching: {
			type: [ConferenceTitle],
			description: 'The conferences that read it now and would not any more.'
		},
		firstPublish: 'Boolean',
		titleChanges: 'Boolean',
		textChanges: 'Boolean',
		scopeChanges: 'Boolean'
	}
});

const GuideFileUrl = objectType('GuideFileUrl', {
	fields: { fileId: 'ID', url: 'String', fileName: { type: 'String', nullable: true } }
});

const ImportedGuideFile = objectType('ImportedGuideFile', {
	fields: {
		id: { type: 'ID', description: 'For `file:<id>` in a page text.' },
		fileName: 'String',
		mimeType: 'String',
		size: 'Int'
	}
});

const contentArgs = {
	content: {
		type: 'JSON',
		nullable: true,
		description:
			'The text as a TipTap document: paragraph, heading (level 2–4), bulletList, orderedList, listItem, blockquote, horizontalRule, hardBreak, image (`src: "file:<id>"`, `alt`, `title` as caption), callout (`icon`: a Phosphor icon name such as `info`, `question`, `map-pin`; `color`: info|success|warning|error|neutral; block content), toggle (`summary`; block content), button (`href`, `label`), embed (`url`, YouTube); marks bold, italic, underline, strike, code, link (`href`: http(s), mailto, `guide:<pageId>` or `file:<fileId>`). Either this or `markdown`.'
	},
	markdown: {
		type: 'String',
		nullable: true,
		description:
			'The text as Markdown (preferred): `##`–`####` headings, paragraphs, **bold**, *italic*, ~~strike~~, `code`, lists, `>` quotes, `---`, links (`[text](https://…)`, `[text](guide:<pageId>)` to another page, `[label](file:<fileId>)` to a download), images (`![caption](file:<fileId>)`), placeholders `{{Konferenz}}`, `{{Gremium}}`, `{{Themen}}`. Either this or `content`.'
	}
} as const;

const contentArgSchemas = {
	content: guideContentSchema.nullish(),
	markdown: guideMarkdownSchema.nullish()
};

queryField('agendaItemCommitteeText', {
	description:
		"The published committee text of an agenda item (its guide page's published version) as Markdown, for judging its papers; null while nothing is published. `reviewPapers` or `editGuide` in its conference (NOT_FOUND otherwise).",
	type: AgendaItemCommitteeText,
	nullable: true,
	args: { agendaItemId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanReadAgendaItemCommitteeText({ ctx, agendaItemId: args.agendaItemId });
		const text = await publishedCommitteeText(args.agendaItemId);
		if (!text) return null;
		const { pdfFileId, ...rest } = text;
		return { ...rest, pdfUrl: await downloadUrlOf(pdfFileId) };
	}
});

liveQueryField(['guidePage', { table: 'guidePageVersion', on: ['created'] }])('guideLibrary', {
	description:
		"The guide pages reaching a conference, drafts and published (their draft's or their published scope reaches it), by title. `editGuide` (project management, content lead) in the conference (FORBIDDEN otherwise).",
	type: [GuidePageRef],
	args: { conferenceId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanEditGuideOf({ ctx, conferenceId: args.conferenceId });
		const ids = await guidePageIdsReaching(args.conferenceId);
		return ctx.guarded.guidePage.findMany({
			where: { id: { in: ids } },
			orderBy: { title: 'asc' }
		});
	}
});

queryField('guideFileUrls', {
	description:
		'Download URLs of guide files (`file:<id>` in page texts), for the editor. `editGuide` in the conference (FORBIDDEN otherwise); ids that are no guide file are left out.',
	type: [GuideFileUrl],
	args: { conferenceId: 'ID', fileIds: ['ID'] },
	resolve: async ({ args, context: ctx }) => {
		await assertCanEditGuideOf({ ctx, conferenceId: args.conferenceId });
		return guideFileUrls(args.fileIds.slice(0, 500));
	}
});

queryField('guidePagePublishPreview', {
	description:
		'What publishing a page would do: the conferences it then reaches and stops reaching, and whether title, text or scope change. Show it before publishing. For whoever may change the page (NOT_FOUND otherwise).',
	type: GuidePublishPreview,
	args: { id: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanEditGuidePage({ ctx, id: args.id });
		return guidePagePublishPreview(args.id);
	}
});

mutationField('createGuidePage', {
	description:
		'Creates a guide page (a draft; nobody reads it before it is published and a sidebar names it), shared as `scope` says, seen from the conference: EVERYWHERE, YEAR or SERIES need the conference to belong to a series (INVALID_INPUT otherwise). `editGuide` (project management, content lead) in the conference (FORBIDDEN otherwise).',
	type: GuidePageRef,
	args: { conferenceId: 'ID', scope: scopeKindEnum, title: 'String', ...contentArgs },
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, each: { ...contentArgSchemas, title: guideTitleSchema } });
		await assertCanEditGuideOf({ ctx, conferenceId: args.conferenceId });
		const content = documentFrom({
			content: args.content,
			markdown: args.markdown
		});
		const id = await createGuidePage({
			conferenceId: args.conferenceId,
			kind: args.scope,
			title: args.title,
			content,
			editorId: editorIdOf(ctx)
		});
		return id;
	}
});

mcpTool({ mutation: 'createGuidePage', textArguments: ['title', 'markdown', 'content'] });

mutationField('ensureGuidePageOf', {
	description:
		"The guide page of a committee (`committeeId`) or of an agenda item (`agendaItemId`), created empty and titled after it when there is none yet. These pages fill the sidebar's committee template and stay in their conference. `editGuide` in its conference (NOT_FOUND otherwise).",
	type: GuidePageRef,
	args: {
		committeeId: { type: 'ID', nullable: true },
		agendaItemId: { type: 'ID', nullable: true }
	},
	resolve: async ({ args, context: ctx }) => {
		const editorId = editorIdOf(ctx);
		let id: string;
		if (args.committeeId) {
			await assertCanEditGuideOfCommittee({ ctx, committeeId: args.committeeId });
			id = await ensureOwnedGuidePage({ committeeId: args.committeeId, editorId });
		} else if (args.agendaItemId) {
			await assertCanEditGuideOfAgendaItem({ ctx, agendaItemId: args.agendaItemId });
			id = await ensureOwnedGuidePage({ agendaItemId: args.agendaItemId, editorId });
		} else {
			throw apiError({ code: 'INVALID_INPUT', message: m.guideOwnerMissing() });
		}
		return id;
	}
});

mcpTool({ mutation: 'ensureGuidePageOf', idempotent: true });

mutationField('updateGuidePageDraft', {
	description:
		"Writes a page's draft: its title and/or text (as Markdown or TipTap JSON); left out keeps them. Participants read it only once it is published. Markdown over a draft with callouts, toggles, buttons or embeds would drop them: CONFLICT unless `replaceRichBlocks`. CONFLICT as well when the draft changed since `expectedDraftUpdatedAt`. For whoever holds `editGuide` in a conference the page reaches (NOT_FOUND otherwise).",
	type: GuidePageRef,
	args: {
		id: 'ID',
		title: { type: 'String', nullable: true },
		...contentArgs,
		replaceRichBlocks: { type: 'Boolean', nullable: true },
		expectedDraftUpdatedAt: {
			type: 'DateTime',
			nullable: true,
			description: 'The `draftUpdatedAt` the editor last saw.'
		}
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({
			args: sent,
			each: { ...contentArgSchemas, title: guideTitleSchema.nullish() }
		});
		await assertCanEditGuidePage({ ctx, id: args.id });
		const current = args.markdown
			? (
					await db.query.guidePage.findFirst({
						where: { id: args.id },
						columns: { content: true }
					})
				)?.content
			: undefined;
		const content = documentFrom({
			content: args.content,
			markdown: args.markdown,
			current,
			replaceRichBlocks: args.replaceRichBlocks ?? false
		});
		await updateGuidePageDraft({
			id: args.id,
			title: args.title,
			content,
			editorId: editorIdOf(ctx),
			expectedDraftUpdatedAt: toDate(args.expectedDraftUpdatedAt)
		});
		return args.id;
	}
});

mcpTool({
	mutation: 'updateGuidePageDraft',
	textArguments: ['title', 'markdown', 'content'],
	idempotent: true
});

mutationField('setGuidePageScope', {
	description:
		"Sets where a general page's draft is shared, seen from the conference (`scope` reaching it); takes effect with the next publish. Committee and agenda item pages stay in their conference (INVALID_INPUT). `editGuide` in the conference, and the page reaching one of the caller's (NOT_FOUND / FORBIDDEN otherwise).",
	type: GuidePageRef,
	args: { id: 'ID', conferenceId: 'ID', scope: scopeKindEnum },
	resolve: async ({ args, context: ctx }) => {
		await assertCanEditGuidePage({ ctx, id: args.id });
		await assertCanEditGuideOf({ ctx, conferenceId: args.conferenceId });
		await setGuidePageScope({
			id: args.id,
			conferenceId: args.conferenceId,
			kind: args.scope,
			editorId: editorIdOf(ctx)
		});
		return args.id;
	}
});

mcpTool({ mutation: 'setGuidePageScope', idempotent: true });

mutationField('publishGuidePage', {
	description:
		"Publishes a page's draft as a new version: participants of every conference its scope reaches read it from now on, where a sidebar names it. Read `guidePagePublishPreview` first and show it. An agenda item page renders its committee text (PDF) on publish; a failed render fails the publish. For whoever may change the page (NOT_FOUND otherwise).",
	type: GuidePageRef,
	args: { id: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanEditGuidePage({ ctx, id: args.id });
		await publishGuidePage({
			id: args.id,
			editorId: editorIdOf(ctx),
			render: renderCommitteeText
		});
		return args.id;
	}
});

mcpTool({ mutation: 'publishGuidePage', outward: true });

mutationField('restoreGuidePageVersion', {
	description:
		"Copies a published version's title, text and scope into the page's draft; publish to make it current again. For whoever may change the page (NOT_FOUND otherwise).",
	type: GuidePageRef,
	args: { id: 'ID', versionId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanEditGuidePage({ ctx, id: args.id });
		await restoreGuidePageVersion({
			id: args.id,
			versionId: args.versionId,
			editorId: editorIdOf(ctx)
		});
		return args.id;
	}
});

mutationField('importGuideFile', {
	description:
		'Downloads a file (image or PDF, up to 20 MB) from an allowed host (the old guide: guide.dmun.de, cdn.dmun.de) and stores it as a guide file; answers its id for `file:<id>` in a page. Other hosts, types and sizes are refused (INVALID_INPUT). `editGuide` in the conference (FORBIDDEN otherwise).',
	type: ImportedGuideFile,
	args: { conferenceId: 'ID', url: 'String' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanEditGuideOf({ ctx, conferenceId: args.conferenceId });
		return importGuideFile({
			conferenceId: args.conferenceId,
			url: args.url,
			hosts: GUIDE_IMPORT_HOSTS
		});
	}
});

mcpTool({ mutation: 'importGuideFile', textArguments: ['url'] });

mutationField('deleteGuidePage', {
	description:
		'Deletes a general page with its versions. CONFLICT while a published sidebar names it; committee and agenda item pages go with their committee or agenda item (INVALID_INPUT). For whoever may change the page (NOT_FOUND otherwise).',
	type: 'Boolean',
	args: { id: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanDeleteGuidePage({ ctx, id: args.id });
		await deleteGuidePage(args.id);
		return true;
	}
});
