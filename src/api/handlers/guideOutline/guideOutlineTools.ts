import { validated, toDate } from '#api/services/argSchemas';
import {
	queryField,
	mutationField,
	enumType,
	inputType,
	objectType,
	type ApiContext
} from '#api/rumble';
import { mcpTool } from '#api/mcp/mcpTool';
import { apiError } from '#api/services/errors';
import { m } from '#lib/paraglide/messages';
import type { Outline } from '#lib/guide/outline';
import { editorIdOf, assertCanEditGuidePage } from '../guidePage/guidePagePermissions';
import { publishGuidePage } from '../guidePage/guidePageService';
import { renderCommitteeText } from '../guidePage/committeeText';
import { assertCanEditGuideOutline } from './guideOutlinePermissions';
import {
	commandEdit,
	editOutlineDraft,
	outlineArgSchema,
	publishOutline,
	saveOutlineDraft
} from './guideOutlineService';
import {
	guideCommitteeMatrix,
	guidePendingChanges,
	guideVisibility
} from './guideWorkspaceService';
import {
	AUDIENCE_TYPES,
	SLOT_TYPES,
	audienceArgSchema,
	labelArgSchema,
	slotsArgSchema,
	titleArgSchema
} from './outlineArgs';
import {
	addEntryTo,
	addSectionAt,
	changeEntry,
	changeSection,
	deleteEntry,
	deleteSection,
	moveBlockTo,
	moveEntryTo,
	moveSlot,
	setOverview,
	setTemplate,
	type BlockRef,
	type CommandResult
} from './outlineCommands';

/**
 * The guide sidebar change by change, and the team workspace's views (`team/guide`), for the app
 * and assistants: each change reads the draft, applies one edit (`outlineCommands`) and saves
 * it, refused (CONFLICT) when `expectedDraftUpdatedAt` is given and the draft moved on since.
 */

// --- Types ------------------------------------------------------------------------------------

const audienceTypeEnum = enumType('GuideAudienceType', {
	description: 'Who a section or entry is for; supervisors and the team see everything.',
	values: AUDIENCE_TYPES
});

const AudienceInput = inputType('GuideAudienceInput', {
	fields: {
		type: audienceTypeEnum,
		roleIds: {
			type: ['ID'],
			nullable: true,
			description: 'With `customRoles`: custom roles of the conference (at least one).'
		}
	}
});

const slotTypeEnum = enumType('GuideTemplateSlotType', {
	description:
		'A slot of the committee template: a page shared by all committees, the committee’s own page, or its agenda items’ pages.',
	values: SLOT_TYPES
});

const SlotInput = inputType('GuideTemplateSlotInput', {
	fields: {
		type: slotTypeEnum,
		pageId: { type: 'ID', nullable: true, description: 'With `page`: the shared page.' },
		label: { type: 'String', nullable: true, description: 'Instead of the page title.' }
	}
});

const DraftChange = objectType('GuideOutlineDraftChange', {
	description: 'The sidebar draft after a change.',
	fields: {
		draft: { type: 'JSON', description: 'The whole draft (`#lib/guide/outline`).' },
		draftUpdatedAt: {
			type: 'DateTime',
			description: 'Pass it as `expectedDraftUpdatedAt` with the next change.'
		},
		sectionId: { type: 'String', nullable: true, description: 'The section a change created.' }
	}
});

const visibilityEnum = enumType('GuideVisibility', {
	description:
		'`all` of it, `some` (entries with their own audience are hidden), `own` (only the section of their own committee), `none`.',
	values: ['all', 'some', 'own', 'none'] as const
});

const ReaderGroupView = objectType('GuideReaderGroupView', {
	fields: {
		type: { type: 'String', description: 'delegates, nonStateActors, customRole or supervisors.' },
		roleId: { type: 'ID', nullable: true },
		roleName: { type: 'String', nullable: true }
	}
});

const VisibilityRowView = objectType('GuideVisibilityRow', {
	fields: {
		kind: { type: 'String', description: 'section, entry (with its own audience) or template.' },
		key: 'String',
		title: 'String',
		sectionId: { type: 'String', nullable: true },
		cells: { type: [visibilityEnum], description: 'One per group, in their order.' }
	}
});

const VisibilityView = objectType('GuideVisibilityView', {
	description: "Who sees what of a conference's guide sidebar.",
	fields: { groups: [ReaderGroupView], rows: [VisibilityRowView] }
});

const pageStateEnum = enumType('GuidePageState', {
	description: 'Never published, published as it stands, or changed since.',
	values: ['DRAFT', 'PUBLISHED', 'CHANGED'] as const
});

const MatrixPageView = objectType('GuideMatrixPage', {
	fields: { id: 'ID', title: 'String', state: pageStateEnum }
});

const MatrixCellView = objectType('GuideMatrixCell', {
	fields: {
		kind: {
			type: 'String',
			description:
				'page, missing (create it with ensureGuidePageOf for the committee or agenda item) or none (the committee has fewer agenda items).'
		},
		pageId: { type: 'ID', nullable: true },
		title: { type: 'String', nullable: true },
		state: { type: pageStateEnum, nullable: true },
		committeeId: { type: 'ID', nullable: true },
		agendaItemId: { type: 'ID', nullable: true }
	}
});

const MatrixRowView = objectType('GuideMatrixRow', {
	fields: {
		kind: {
			type: 'String',
			description: 'shared (one page for all), committeePage or agendaItem.'
		},
		key: 'String',
		label: { type: 'String', nullable: true },
		number: { type: 'Int', nullable: true, description: 'The agenda item number (agendaItem).' },
		page: { type: MatrixPageView, nullable: true, description: 'The shared page.' },
		cells: { type: [MatrixCellView], description: 'One per committee, in their order.' }
	}
});

const MatrixCommitteeView = objectType('GuideMatrixCommittee', {
	fields: {
		id: 'ID',
		name: 'String',
		abbreviation: 'String',
		published: { type: 'Int', description: 'Its own pages published as they stand.' },
		total: { type: 'Int', description: 'Its own pages the template asks for.' }
	}
});

const MatrixView = objectType('GuideCommitteeMatrixView', {
	description: "A conference's committee template against its committees.",
	fields: {
		hasTemplate: {
			type: 'Boolean',
			description: 'Without one, the committee and agenda item pages.'
		},
		committees: [MatrixCommitteeView],
		rows: [MatrixRowView]
	}
});

const PendingPageView = objectType('GuidePendingPage', {
	fields: { id: 'ID', title: 'String', kind: 'String', state: pageStateEnum }
});

const PendingView = objectType('GuidePendingChanges', {
	description: 'What publishing the guide’s changes would publish.',
	fields: {
		pages: {
			type: [PendingPageView],
			description: 'Pages the draft sidebar uses that are not published as they stand.'
		},
		sidebarChanged: {
			type: 'Boolean',
			description: 'The sidebar draft differs from what is published.'
		},
		sidebarPublished: { type: 'Boolean', description: 'A sidebar was ever published.' }
	}
});

const PublishedChanges = objectType('GuidePublishedChanges', {
	fields: { publishedPageIds: ['ID'], sidebarPublished: 'Boolean' }
});

// --- Reading ----------------------------------------------------------------------------------

const EDIT_GUIDE = '`editGuide` in the conference (FORBIDDEN otherwise).';

queryField('guideVisibility', {
	description: `Who sees what of a conference's guide sidebar, as the workspace's visibility tab shows it: a row per section, per entry with its own audience and for the committee template, a cell per reader group (delegates, NA, each custom role, supervisors). ${EDIT_GUIDE}`,
	type: VisibilityView,
	args: {
		conferenceId: 'ID',
		draft: {
			type: 'Boolean',
			nullable: true,
			description: 'The draft (default) or what is published.'
		}
	},
	resolve: async ({ args, context: ctx }) => {
		await assertCanEditGuideOutline({ ctx, conferenceId: args.conferenceId });
		return guideVisibility({ conferenceId: args.conferenceId, draft: args.draft ?? true });
	}
});

queryField('guideCommitteeMatrix', {
	description: `The draft's committee template against the committees, as the workspace's committee tab shows it: a row per slot (agenda item pages one per agenda item number), each committee's page state or what is missing, and per committee how many of its own pages are published. ${EDIT_GUIDE}`,
	type: MatrixView,
	args: { conferenceId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanEditGuideOutline({ ctx, conferenceId: args.conferenceId });
		return guideCommitteeMatrix(args.conferenceId);
	}
});

queryField('guidePendingChanges', {
	description: `What "publish changes" would publish: the pages the draft sidebar uses (with the template, the committee and agenda item pages) that are not published as they stand, and whether the sidebar changed. ${EDIT_GUIDE}`,
	type: PendingView,
	args: { conferenceId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanEditGuideOutline({ ctx, conferenceId: args.conferenceId });
		return guidePendingChanges(args.conferenceId);
	}
});

// --- Changing ---------------------------------------------------------------------------------

/** Checks the caller and changes the draft with one command. */
async function changeDraft({
	ctx,
	conferenceId,
	expected,
	command
}: {
	ctx: ApiContext;
	conferenceId: string;
	expected: Date | null | undefined;
	command: (outline: Outline) => CommandResult;
}) {
	await assertCanEditGuideOutline({ ctx, conferenceId });
	const saved = await editOutlineDraft({
		conferenceId,
		editorId: editorIdOf(ctx),
		expectedDraftUpdatedAt: expected,
		edit: commandEdit(command)
	});
	return { ...saved, sectionId: saved.sectionId ?? null };
}

/**
 * A section, the template or the topic overview, from `sectionId`, `template: true` or
 * `topicOverview: true` (exactly one).
 */
function blockOf({
	sectionId,
	template,
	topicOverview
}: {
	sectionId?: string | null;
	template?: boolean | null;
	topicOverview?: boolean | null;
}): BlockRef {
	const named = [Boolean(sectionId), Boolean(template), Boolean(topicOverview)];
	if (named.filter(Boolean).length !== 1) {
		throw apiError({ code: 'INVALID_INPUT', message: m.guideOutlineSectionOrTemplate() });
	}
	if (sectionId) return { sectionId };
	return template ? 'template' : 'topics';
}

/** Where an entry goes: a section or the template (exactly one). */
function entryTargetOf(args: { sectionId?: string | null; template?: boolean | null }) {
	const block = blockOf(args);
	return block === 'topics' ? 'template' : block;
}

const CHANGE =
	"Changes the conference's sidebar draft (participants see it once published). `editGuide` in the conference (FORBIDDEN otherwise); NOT_FOUND when what it names is not in the draft; INVALID_INPUT when the result does not fit (pages that do not reach the conference, roles that are not its custom roles). Answers the draft and its `draftUpdatedAt`; with `expectedDraftUpdatedAt` a draft changed since then is left alone (CONFLICT): read `guideOutlineOf` again.";

const OUTLINE_DESCRIPTION =
	'The whole sidebar as JSON: `{ sections: [{ id, title, audience, entries: [{ pageId, label?, audience? }] }], committeeTemplate?: { position, titleFormat: "COMMITTEE_NAME", slots: [{ type: "page", pageId, label? } | { type: "committeePage", label? } | { type: "agendaItemPages" }] } }`. An audience is `{ type: "everyone" | "delegates" | "nonStateActors" | "supervisors" }` or `{ type: "customRoles", roleIds: [...] }`; supervisors and the team see everything. The template makes one section per committee, for its delegates, at `position` among the sections. Every page has to reach the conference, every role be one of its custom roles.';

const commonArgs = {
	conferenceId: 'ID',
	expectedDraftUpdatedAt: {
		type: 'DateTime',
		nullable: true,
		description: 'The `draftUpdatedAt` last read; refuses (CONFLICT) once the draft moved on.'
	}
} as const;

mutationField('updateGuideOutlineDraft', {
	description: `Writes a conference's sidebar draft, replacing it whole; participants see it once published. For small changes prefer the single ones (addGuideSection, addGuideEntry, moveGuideEntry, …), which keep the rest as it is. \`editGuide\` in the conference (FORBIDDEN otherwise), INVALID_INPUT for an outline that does not fit; with \`expectedDraftUpdatedAt\` a draft changed since then is left alone (CONFLICT). ${OUTLINE_DESCRIPTION}`,
	type: DraftChange,
	args: { ...commonArgs, outline: 'JSON' },
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, each: { outline: outlineArgSchema } });
		await assertCanEditGuideOutline({ ctx, conferenceId: args.conferenceId });
		const saved = await saveOutlineDraft({
			conferenceId: args.conferenceId,
			outline: args.outline,
			editorId: editorIdOf(ctx),
			expectedDraftUpdatedAt: toDate(args.expectedDraftUpdatedAt)
		});
		return { ...saved, sectionId: null };
	}
});

mcpTool({ mutation: 'updateGuideOutlineDraft', textArguments: ['outline'], idempotent: true });

mutationField('addGuideSection', {
	description: `Adds a section to the sidebar, last or at \`position\` among the blocks (the sections and the committee template, in the sidebar's order); answers its \`sectionId\`. ${CHANGE}`,
	type: DraftChange,
	args: {
		...commonArgs,
		title: 'String',
		audience: {
			type: AudienceInput,
			nullable: true,
			description: 'Who it is for (default: everyone).'
		},
		position: { type: 'Int', nullable: true }
	},
	resolve: ({ args: sent, context: ctx }) => {
		const args = validated({
			args: sent,
			each: { audience: audienceArgSchema.nullish(), title: titleArgSchema }
		});
		return changeDraft({
			ctx,
			conferenceId: args.conferenceId,
			expected: toDate(args.expectedDraftUpdatedAt),
			command: (outline) =>
				addSectionAt({
					outline,
					title: args.title,
					audience: args.audience ?? undefined,
					position: args.position ?? undefined
				})
		});
	}
});

mcpTool({ mutation: 'addGuideSection', textArguments: ['title'] });

mutationField('updateGuideSection', {
	description: `Renames a section or changes who it is for; what is left out stays. ${CHANGE}`,
	type: DraftChange,
	args: {
		...commonArgs,
		sectionId: 'ID',
		title: { type: 'String', nullable: true },
		audience: { type: AudienceInput, nullable: true, description: 'Who it is for.' }
	},
	resolve: ({ args: sent, context: ctx }) => {
		const args = validated({
			args: sent,
			each: { audience: audienceArgSchema.nullish(), title: titleArgSchema.nullish() }
		});
		return changeDraft({
			ctx,
			conferenceId: args.conferenceId,
			expected: toDate(args.expectedDraftUpdatedAt),
			command: (outline) =>
				changeSection({
					outline,
					sectionId: args.sectionId,
					title: args.title ?? undefined,
					audience: args.audience ?? undefined
				})
		});
	}
});

mcpTool({ mutation: 'updateGuideSection', textArguments: ['title'], idempotent: true });

mutationField('removeGuideSection', {
	description: `Removes a section with its entries (the pages stay). ${CHANGE}`,
	type: DraftChange,
	args: { ...commonArgs, sectionId: 'ID' },
	resolve: ({ args, context: ctx }) =>
		changeDraft({
			ctx,
			conferenceId: args.conferenceId,
			expected: toDate(args.expectedDraftUpdatedAt),
			command: (outline) => deleteSection({ outline, sectionId: args.sectionId })
		})
});

mcpTool({ mutation: 'removeGuideSection' });

mutationField('moveGuideSection', {
	description: `Moves a section (\`sectionId\`), the committee template (\`template: true\`) or the topic overview (\`topicOverview: true\`) to \`position\` among the blocks (the sections, the template and the overview, in the sidebar's order; past the end: last). ${CHANGE}`,
	type: DraftChange,
	args: {
		...commonArgs,
		sectionId: { type: 'ID', nullable: true },
		template: { type: 'Boolean', nullable: true },
		topicOverview: { type: 'Boolean', nullable: true },
		position: 'Int'
	},
	resolve: ({ args, context: ctx }) =>
		changeDraft({
			ctx,
			conferenceId: args.conferenceId,
			expected: toDate(args.expectedDraftUpdatedAt),
			command: (outline) => moveBlockTo({ outline, block: blockOf(args), position: args.position })
		})
});

mcpTool({ mutation: 'moveGuideSection', idempotent: true });

mutationField('addGuideEntry', {
	description: `Lists a page in a section, last or before the entry at \`position\`. The page has to reach the conference (\`guideLibrary\`). ${CHANGE}`,
	type: DraftChange,
	args: {
		...commonArgs,
		sectionId: 'ID',
		pageId: 'ID',
		position: { type: 'Int', nullable: true },
		label: { type: 'String', nullable: true },
		audience: {
			type: AudienceInput,
			nullable: true,
			description: 'Only for these readers of the section (default: all of them).'
		}
	},
	resolve: ({ args: sent, context: ctx }) => {
		const args = validated({
			args: sent,
			each: { audience: audienceArgSchema.nullish(), label: labelArgSchema.nullish() }
		});
		return changeDraft({
			ctx,
			conferenceId: args.conferenceId,
			expected: toDate(args.expectedDraftUpdatedAt),
			command: (outline) =>
				addEntryTo({
					outline,
					sectionId: args.sectionId,
					pageId: args.pageId,
					position: args.position ?? undefined,
					label: args.label || undefined,
					audience: args.audience ?? undefined
				})
		});
	}
});

mcpTool({ mutation: 'addGuideEntry', textArguments: ['label'] });

mutationField('updateGuideEntry', {
	description: `Changes the entry of a page in a section (its first, should the section list the page twice): its label or its own audience. Left out stays, \`null\` clears (the page title; the section's audience). ${CHANGE}`,
	type: DraftChange,
	args: {
		...commonArgs,
		sectionId: 'ID',
		pageId: 'ID',
		label: { type: 'String', nullable: true },
		audience: {
			type: AudienceInput,
			nullable: true,
			description: 'Only for these readers of the section; null: all of them.'
		}
	},
	resolve: ({ args: sent, context: ctx }) => {
		const args = validated({
			args: sent,
			each: { audience: audienceArgSchema.nullish(), label: labelArgSchema.nullish() }
		});
		return changeDraft({
			ctx,
			conferenceId: args.conferenceId,
			expected: toDate(args.expectedDraftUpdatedAt),
			command: (outline) =>
				changeEntry({
					outline,
					sectionId: args.sectionId,
					pageId: args.pageId,
					label: args.label,
					audience: args.audience
				})
		});
	}
});

mcpTool({ mutation: 'updateGuideEntry', textArguments: ['label'], idempotent: true });

mutationField('moveGuideEntry', {
	description: `Moves the entry of a page (\`sectionId\`, \`pageId\`) within its section, into another (\`toSectionId\`) or into the committee template as a page shared by all committees (\`toTemplate: true\`), before what stands at \`position\` once it left (left out or past the end: last). ${CHANGE}`,
	type: DraftChange,
	args: {
		...commonArgs,
		sectionId: 'ID',
		pageId: 'ID',
		toSectionId: { type: 'ID', nullable: true },
		toTemplate: { type: 'Boolean', nullable: true },
		position: { type: 'Int', nullable: true }
	},
	resolve: ({ args, context: ctx }) =>
		changeDraft({
			ctx,
			conferenceId: args.conferenceId,
			expected: toDate(args.expectedDraftUpdatedAt),
			command: (outline) =>
				moveEntryTo({
					outline,
					from: { sectionId: args.sectionId, pageId: args.pageId },
					to: {
						block: entryTargetOf({ sectionId: args.toSectionId, template: args.toTemplate }),
						position: args.position ?? undefined
					}
				})
		})
});

mcpTool({ mutation: 'moveGuideEntry', idempotent: true });

mutationField('removeGuideEntry', {
	description: `Takes a page out of a section (its first entry there); the page stays. ${CHANGE}`,
	type: DraftChange,
	args: { ...commonArgs, sectionId: 'ID', pageId: 'ID' },
	resolve: ({ args, context: ctx }) =>
		changeDraft({
			ctx,
			conferenceId: args.conferenceId,
			expected: toDate(args.expectedDraftUpdatedAt),
			command: (outline) => deleteEntry({ outline, sectionId: args.sectionId, pageId: args.pageId })
		})
});

mcpTool({ mutation: 'removeGuideEntry' });

mutationField('setGuideTemplate', {
	description: `Switches the committee template on or off. It makes one section per committee, for its delegates. Switched on it starts with the committee's page and its agenda items' pages after the first section, or takes \`slots\` (which replace the slots it has). ${CHANGE}`,
	type: DraftChange,
	args: { ...commonArgs, enabled: 'Boolean', slots: { type: [SlotInput], nullable: true } },
	resolve: ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, each: { slots: slotsArgSchema.nullish() } });
		return changeDraft({
			ctx,
			conferenceId: args.conferenceId,
			expected: toDate(args.expectedDraftUpdatedAt),
			command: (outline) =>
				setTemplate({ outline, enabled: args.enabled, slots: args.slots ?? undefined })
		});
	}
});

mcpTool({ mutation: 'setGuideTemplate', textArguments: ['slots'], idempotent: true });

mutationField('setGuideTopicOverview', {
	description: `Switches the topic overview on or off: one section listing every committee's page (labelled with the committee's name) with its agenda items' pages beneath, so readers without a committee of their own can prepare all topics. Delegates never see it (they have their committee section); it is for non-state actors, supervisors (besides their committee sections) and the custom roles in \`roleIds\`. A new one stands last (move it with moveGuideSection, \`topicOverview: true\`) and is for non-state actors and supervisors; what is left out stays. ${CHANGE}`,
	type: DraftChange,
	args: {
		...commonArgs,
		enabled: 'Boolean',
		title: { type: 'String', nullable: true },
		nonStateActors: { type: 'Boolean', nullable: true },
		supervisors: { type: 'Boolean', nullable: true },
		roleIds: {
			type: ['ID'],
			nullable: true,
			description: 'Custom roles of the conference that read it (replaces the list).'
		}
	},
	resolve: ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, each: { title: titleArgSchema.nullish() } });
		return changeDraft({
			ctx,
			conferenceId: args.conferenceId,
			expected: toDate(args.expectedDraftUpdatedAt),
			command: (outline) =>
				setOverview({
					outline,
					enabled: args.enabled,
					title: args.title ?? undefined,
					defaultTitle: m.guideTopicOverviewTitle(),
					readers: {
						...(typeof args.nonStateActors === 'boolean'
							? { nonStateActors: args.nonStateActors }
							: {}),
						...(typeof args.supervisors === 'boolean' ? { supervisors: args.supervisors } : {}),
						...(args.roleIds ? { roleIds: [...new Set(args.roleIds)] } : {})
					}
				})
		});
	}
});

mcpTool({ mutation: 'setGuideTopicOverview', textArguments: ['title'], idempotent: true });

mutationField('moveGuideTemplateSlot', {
	description: `Moves a slot of the committee template from index \`from\` to index \`to\` (past the end: last). ${CHANGE}`,
	type: DraftChange,
	args: { ...commonArgs, from: 'Int', to: 'Int' },
	resolve: ({ args, context: ctx }) =>
		changeDraft({
			ctx,
			conferenceId: args.conferenceId,
			expected: toDate(args.expectedDraftUpdatedAt),
			command: (outline) => moveSlot({ outline, from: args.from, to: args.to })
		})
});

mcpTool({ mutation: 'moveGuideTemplateSlot' });

mutationField('publishGuideChanges', {
	description: `Publishes the guide's changes like the workspace's "publish changes": first the pages waiting to be published (\`guidePendingChanges\`; \`pageIds\` picks some of them), then the sidebar draft. Participants of every conference a published page reaches read it from now on. Read \`guidePendingChanges\` (and \`guidePagePublishPreview\` for shared pages) and show it first. Pages already published stay so when the sidebar fails (CONFLICT, naming pages it uses that are still unpublished). ${EDIT_GUIDE}`,
	type: PublishedChanges,
	args: { conferenceId: 'ID', pageIds: { type: ['ID'], nullable: true } },
	resolve: async ({ args, context: ctx }) => {
		await assertCanEditGuideOutline({ ctx, conferenceId: args.conferenceId });
		const pending = (await guidePendingChanges(args.conferenceId)).pages.map((page) => page.id);
		const picked = args.pageIds ? pending.filter((id) => args.pageIds?.includes(id)) : pending;
		for (const id of picked) await assertCanEditGuidePage({ ctx, id });
		const editorId = editorIdOf(ctx);
		for (const id of picked) {
			await publishGuidePage({ id, editorId, render: renderCommitteeText });
		}
		await publishOutline({ conferenceId: args.conferenceId, editorId });
		return { publishedPageIds: picked, sidebarPublished: true };
	}
});

mcpTool({ mutation: 'publishGuideChanges', outward: true });
