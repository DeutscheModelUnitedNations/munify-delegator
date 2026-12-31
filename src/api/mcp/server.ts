import {
	fromJsonSchema,
	McpServer,
	type CallToolResult,
	type ToolAnnotations
} from '@modelcontextprotocol/server';
import { parse, type GraphQLSchema } from 'graphql';
import type { RequestEvent } from '@sveltejs/kit';
import { z } from 'zod';
import { recordMcpCall } from '#api/handlers/mcpAuditEntry/mcpAuditEntryService';
import { logger } from '#lib/logger';
import { REDACTED, SMALL_GROUP } from './classification';
import { executableSchema, runRedacted, runUnredacted, validationProblems } from './execute';
import { answerOf, checkedQuery, failureOf, McpRefusal, refusal } from './toolResults';
import {
	assertCanUseMcpIn,
	reachableConferences,
	teamAccessIn,
	type McpPrincipal
} from './mcpPermissions';
import {
	mutationInput,
	mutationOperation,
	mutationToolsOf,
	needsConfirmation,
	previewOf,
	toolAnnotations,
	type MutationTool
} from './mutationTools';
import { mcpAnnotations } from './mcpTool';
import { describeSchema } from './schemaDescription';
import {
	AGENDA_ITEM_QUERY,
	agendaItemContext,
	agendaItemDataSchema,
	ASSIGNMENT_QUERY,
	assignmentDataSchema,
	assignmentOverview,
	COUNT_DIMENSIONS,
	COUNT_QUERY,
	countDataSchema,
	countGroupingProblem,
	MAX_PARTICIPANT_ROWS,
	PAGE_SIZE,
	participantCounts,
	participantFilterSchema,
	participantOverview,
	participantsDataSchema,
	PARTICIPANTS_QUERY
} from './curatedReads';
import { findPage, manualContents, readManualPage, searchManual } from './manual';
import { MANUAL_LOCALES, manualIndexOf } from './manualContent';
import { createAppLinks, LINK_PATTERNS } from './appLinks';
import { teamTodo, teamTodoCounts, teamTodoQuery } from './teamTodo';
import { statisticsInputSchema, statisticsQuery } from './conferenceStatistics';
import {
	PAPER_QUEUE_QUERY,
	paperQueue,
	paperQueueDataSchema,
	paperQueueFilterSchema
} from './paperQueue';
import { PAPER_REVIEWS_QUERY, paperReviews, paperReviewsDataSchema } from './paperReviews';
import { REVIEW_SNIPPETS_QUERY, reviewSnippets, reviewSnippetsDataSchema } from './reviewSnippets';
import {
	AGENDA_ITEM_PAPERS_QUERY,
	agendaItemPapers,
	agendaItemPapersDataSchema,
	agendaItemPapersInputSchema
} from './agendaItemPapers';
import { readSkillFile, skillInstructions, type SkillSnapshot } from './skills';
import { findTeamPages, teamPageAnswer, teamPageEntries } from './teamPages';
import { teamRoutes } from '#lib/data/teamRoutes';
import { localizeHref, type Locale } from '#lib/paraglide/runtime';
import { runWithLocale } from '#api/services/requestLocale';
import { hasAnyRole, type TeamAccess } from '#lib/helpers/teamAccess';
import { PAPER_ROLES } from '#lib/helpers/teamRoles';

/**
 * The MCP server AI assistants talk to (`/mcp`): one instance per request, acting with the
 * caller's own abilities. Every tool but `whoami` names the conference it is about; the call is
 * refused unless the caller may use MCP there (`assertCanUseMcpIn`), and runs with the rules
 * narrowed to that conference (`locals.mcp`). What comes back is redacted (`redact.ts`), and every
 * call is written to the conference's MCP log.
 */

const INSTRUCTIONS = `MUNIFY DELEGATOR manages Model United Nations conferences: registrations, delegations, the assignment of roles and committees, paperwork, the schedule.

You act with the account of the person who connected you, with exactly their rights, and only in conferences whose project management switched on AI assistants.

Start with whoami: it lists the conferences you can work in and the person's team roles there. Every other tool takes the conferenceId it is about.

Personal data never reaches you. Names, contact details, address lines, birthdays, gender, diet and every free text by or about people read "${REDACTED}"; null still means "nothing stored". Counts by redacted attributes read "${SMALL_GROUP}" for groups smaller than five. People are ids: give the user the link to each person, application or paper you mean, so they open it in the app. The task tools answer a url per row; for ids from graphql_query, link them yourself, on the same host as those urls: ${LINK_PATTERNS.join('; ')}. You cannot filter, sort or search by personal data, and tools never take personal data as input. Do not ask the user to paste personal data into the conversation.

How DELEGATOR works, what a page or button does and where something is done is in the user manual: search it with search_manual and read a page or section with read_manual before answering such questions, and give the user the links they answer with. Things you cannot do through these tools are done in the app: find_page names the team page, whether the user may open it, and its manual section.

For reading, prefer the task tools (team_todo, participant_overview, participant_counts, conference_statistics, assignment_overview, paper_queue, paper_reviews, review_snippets, agenda_item_context, agenda_item_papers). graphql_query runs any read-only query; graphql_schema describes the types and marks what is redacted.

Changes go through the dedicated tools, one per action. Tools whose change reaches people outside the team (participants, the public) answer with a preview first: show it to the user and call again with confirm: true only once they agreed.`;

interface ToolCall {
	event: RequestEvent;
	principal: McpPrincipal;
	clientId: string | undefined;
	/** The app's origin, which links into it point at. */
	origin: string;
}

/** Refuses a call about a conference the caller may not use MCP in; undefined when they may. */
async function accessRefusal({
	principal,
	conferenceId
}: {
	principal: McpPrincipal;
	conferenceId: string;
}) {
	try {
		await assertCanUseMcpIn({ principal, conferenceId });
		return undefined;
	} catch (error) {
		return refusal(error instanceof McpRefusal ? error.message : 'Unexpected error.');
	}
}

/** Runs `fn` with the rules narrowed to the conference (`locals.mcp`), and how it ended. */
async function runInConference({
	call,
	conferenceId,
	fn
}: {
	call: ToolCall;
	conferenceId: string;
	fn: () => Promise<unknown>;
}) {
	call.event.locals.mcp = { ...call.principal, conferenceId };
	try {
		return { result: answerOf(await fn()), outcome: 'OK' as const, message: undefined };
	} catch (error) {
		const failure = failureOf(error);
		return { result: refusal(failure.message), ...failure };
	} finally {
		call.event.locals.mcp = undefined;
	}
}

/**
 * Runs one tool call about a conference: checks the caller may use MCP there, narrows the rules
 * to it, runs `fn`, and logs the call with how it ended. A call about a conference the caller may
 * not use is not logged: the log is that conference's team's.
 */
async function aboutConference({
	call,
	tool,
	args,
	conferenceId,
	fn
}: {
	call: ToolCall;
	tool: string;
	args: Record<string, unknown>;
	conferenceId: string;
	fn: () => Promise<unknown>;
}): Promise<CallToolResult> {
	const denied = await accessRefusal({ principal: call.principal, conferenceId });
	if (denied) return denied;
	const started = Date.now();
	const { result, outcome, message } = await runInConference({ call, conferenceId, fn });
	await recordMcpCall({
		conferenceId,
		userId: call.principal.userId,
		clientId: call.clientId,
		tool,
		arguments: args,
		outcome,
		message,
		durationMs: Date.now() - started
	}).catch((error) => logger.error('Writing the MCP log failed', error));
	return result;
}

const conferenceIdSchema = z.string().min(1).describe('The conference (see whoami).');

const READ_ONLY: ToolAnnotations = { readOnlyHint: true, openWorldHint: false };

/** The skills as MCP skills, and `read_skill` for clients that do not load those. */
function registerSkills({ server, skills }: { server: McpServer; skills: SkillSnapshot }) {
	skills.catalog.attach(server);
	registerSkillTool({ server, skills });
}

/** `read_skill`, for clients that do not load the MCP skills themselves. */
function registerSkillTool({ server, skills }: { server: McpServer; skills: SkillSnapshot }) {
	const names = skills.entries.map((entry) => entry.frontmatter.name);
	server.registerTool(
		'read_skill',
		{
			description: `Reads a skill this server offers (${names.join(', ')}): instructions for a whole task, such as correcting a paper. Read its SKILL.md before you start the task, then the files it points to (paths relative to the skill, such as references/guide.md).`,
			inputSchema: z.object({
				skill: z
					.string()
					.min(1)
					.describe(`The skill: ${names.join(', ')}.`),
				path: z.string().min(1).default('SKILL.md').describe('A file of the skill.')
			}),
			annotations: READ_ONLY
		},
		async ({ skill, path }) => {
			const file = readSkillFile({ snapshot: skills, skill, path });
			return 'text' in file
				? { content: [{ type: 'text', text: file.text }] }
				: refusal(file.problem);
		}
	);
}

const MAX_MANUAL_HITS = 20;

const manualLocaleSchema = z
	.enum(MANUAL_LOCALES)
	.default('de')
	.describe(
		'The language to read the manual in: the one the user writes in (de or en). Pages not translated yet come in German.'
	);

/**
 * `search_manual` and `read_manual`: the user manual (`/docs`), which everyone may read. About no
 * conference, so not logged in a conference's MCP log.
 */
function registerManualTools({ server, origin }: { server: McpServer; origin: string }) {
	server.registerTool(
		'search_manual',
		{
			description:
				'Searches DELEGATOR\'s user manual: how the app works, what its pages and buttons do, where something is done and who may do it. Answers the best matching sections with a snippet and a link into the manual; read a whole section with read_manual. Search in the user\'s language with a few keywords ("Zahlung bestätigen", "seat planning"), not a whole sentence.',
			inputSchema: z.object({
				query: z.string().min(1).max(200).describe('Keywords to search for.'),
				locale: manualLocaleSchema,
				limit: z.number().int().min(1).max(MAX_MANUAL_HITS).default(5)
			}),
			annotations: READ_ONLY
		},
		async ({ query, locale, limit }) => {
			const index = manualIndexOf({ locale, origin });
			const hits = searchManual({ index, query, limit });
			return answerOf({
				hits,
				note:
					hits.length === 0
						? 'Nothing matched. Try other or fewer keywords, the other language, or read_manual without a page for the table of contents.'
						: undefined
			});
		}
	);

	server.registerTool(
		'read_manual',
		{
			description:
				"Reads DELEGATOR's user manual as Markdown with links into the app. Without a page: the table of contents, every page with its sections. With a page (as search_manual names it, e.g. user-manual/team/formalities): the whole page, or with a section id (e.g. payments) just that section and its subsections.",
			inputSchema: z.object({
				page: z.string().min(1).optional().describe('The page, as search_manual names it.'),
				section: z.string().min(1).optional().describe('A section id of the page.'),
				locale: manualLocaleSchema
			}),
			annotations: READ_ONLY
		},
		async ({ page, section, locale }) => {
			const { pages } = manualIndexOf({ locale, origin });
			if (!page) return answerOf({ pages: manualContents(pages) });
			const found = findPage({ pages, page });
			if (!found) {
				return refusal(
					`The manual has no page "${page}". Its pages: ${pages.map((candidate) => candidate.page).join(', ')}.`
				);
			}
			const read = readManualPage({ page: found, section });
			return 'problem' in read ? refusal(read.problem) : answerOf(read);
		}
	);
}

const MAX_PAGE_HITS = 10;

/** The team pages matching `query` (all without one), as `find_page` answers them. */
function teamPagesFor({
	query,
	limit,
	locale,
	access,
	conferenceId,
	origin
}: {
	query: string | undefined;
	limit: number;
	locale: Locale;
	access: TeamAccess | undefined;
	conferenceId: string | undefined;
	origin: string;
}) {
	return runWithLocale({
		locale,
		fn: () => {
			const entries = teamPageEntries({ routes: teamRoutes, access });
			const location = { origin, localize: (path: string) => localizeHref(path, { locale }) };
			const pages = findTeamPages({ entries, query, limit }).map((entry) =>
				teamPageAnswer({ entry, conferenceId, location })
			);
			return {
				pages,
				note:
					pages.length === 0
						? 'No team page matched. Try other words, or search_manual for where it is described.'
						: undefined
			};
		}
	});
}

/**
 * `find_page`: where in the team area something is done. Without a conference it answers paths
 * and is not logged; with one, URLs and whether the caller may open each page, logged there.
 */
function registerFindPageTool({
	server,
	call,
	origin
}: {
	server: McpServer;
	call: ToolCall;
	origin: string;
}) {
	server.registerTool(
		'find_page',
		{
			description:
				"Finds the page in a conference's team area where something is done (payments, waiting list, seat planning, sending mails, …): its title, its URL in the conference, whether the user may open it with their team roles, and the manual section that explains it (read it with read_manual). Use it to send the user to the app for what you cannot or should not do yourself. Without a query: every team page, in the navigation's order.",
			inputSchema: z.object({
				query: z
					.string()
					.min(1)
					.max(200)
					.optional()
					.describe('A few keywords for the task or page, in German or English.'),
				conferenceId: conferenceIdSchema
					.optional()
					.describe(
						'The conference (see whoami), for URLs and whether the user may open each page.'
					),
				locale: manualLocaleSchema,
				limit: z.number().int().min(1).max(MAX_PAGE_HITS).default(5)
			}),
			annotations: READ_ONLY
		},
		async ({ query, conferenceId, locale, limit }) => {
			if (!conferenceId) {
				return answerOf(
					teamPagesFor({ query, limit, locale, access: undefined, conferenceId, origin })
				);
			}
			return aboutConference({
				call,
				tool: 'find_page',
				args: { query, locale, limit },
				conferenceId,
				fn: async () => {
					const access = await teamAccessIn({ principal: call.principal, conferenceId });
					return teamPagesFor({ query, limit, locale, access, conferenceId, origin });
				}
			});
		}
	);
}

function registerReadTools({ server, call }: { server: McpServer; call: ToolCall }) {
	server.registerTool(
		'whoami',
		{
			description:
				'Who you act as and the conferences you can work in, with the team roles held there. Call this first.',
			annotations: READ_ONLY
		},
		async () => {
			const conferences = await reachableConferences(call.principal);
			return answerOf({
				userId: call.principal.userId,
				systemAdmin: call.principal.isAdmin,
				conferences,
				note:
					conferences.length === 0
						? 'No conference is available: AI assistants are switched on per conference by its project management, and only for its team.'
						: undefined
			});
		}
	);

	server.registerTool(
		'graphql_schema',
		{
			description:
				'Describes the GraphQL API for graphql_query. Without a type: the root queries and their arguments. With a type name: its fields, each marked when it reads [redacted] or is a count shown as <5 for small groups, or the fields of an input type.',
			inputSchema: z.object({
				type: z.string().optional().describe('A type name such as Delegation, or none.')
			}),
			annotations: READ_ONLY
		},
		async ({ type }) => answerOf(describeSchema({ schema: executableSchema, typeName: type }))
	);

	server.registerTool(
		'graphql_query',
		{
			description:
				'Runs one read-only GraphQL query with your rights, for anything the task tools do not cover. Personal data in the answer reads [redacted]. Lists take where, orderBy (asc/desc), limit and offset, but not on personal fields; a list within a list needs a small limit on both, since their product may not exceed 250,000 rows (1000 each without one); see graphql_schema. Example: { delegations(where: { conferenceId: { eq: "…" }, applied: { eq: true } }, limit: 50) { id memberCount assignedRoleId } }',
			inputSchema: z.object({
				conferenceId: conferenceIdSchema,
				query: z.string().min(1).describe('A GraphQL document with exactly one query operation.'),
				variables: z.record(z.string(), z.unknown()).optional()
			}),
			annotations: READ_ONLY
		},
		async ({ conferenceId, query, variables }) =>
			aboutConference({
				call,
				tool: 'graphql_query',
				args: { query, variables },
				conferenceId,
				fn: () => runQuery({ event: call.event, query, variables: variables ?? {} })
			})
	);

	server.registerTool(
		'participant_overview',
		{
			description:
				"The conference's participants with their paperwork (payment, terms, guardian and media consent, attendance, check-in issues), kind of participation, delegation, committee, school, city and country, plus a summary over all of them. Filter and page with the arguments. Needs participant care or project management.",
			inputSchema: z.object({
				conferenceId: conferenceIdSchema,
				filter: participantFilterSchema.optional(),
				offset: z.number().int().min(0).default(0),
				limit: z.number().int().min(1).max(500).default(100)
			}),
			annotations: READ_ONLY
		},
		async ({ conferenceId, filter, offset, limit }) =>
			aboutConference({
				call,
				tool: 'participant_overview',
				args: { filter, offset, limit },
				conferenceId,
				fn: async () => {
					const { rows, complete } = await allParticipantRows({
						conferenceId,
						read: async (variables) =>
							participantsDataSchema.parse(
								await runFixedQuery({ event: call.event, source: PARTICIPANTS_QUERY, variables })
							).conferenceParticipants
					});
					const overview = participantOverview({
						rows,
						filter: filter ?? {},
						offset,
						limit,
						links: createAppLinks({ origin: call.origin, conferenceId })
					});
					return complete ? overview : { ...overview, note: INCOMPLETE };
				}
			})
	);

	server.registerTool(
		'participant_counts',
		{
			description: `Counts the conference's registered participants grouped by up to three of: ${COUNT_DIMENSIONS.join(', ')}. Grouped by gender or foodPreference, groups of fewer than five are left out and summed up as suppressed, and those two can only be counted alone or with each other. Needs participant care or project management.`,
			inputSchema: z.object({
				conferenceId: conferenceIdSchema,
				groupBy: z.array(z.enum(COUNT_DIMENSIONS)).min(1).max(3)
			}),
			annotations: READ_ONLY
		},
		async ({ conferenceId, groupBy }) =>
			aboutConference({
				call,
				tool: 'participant_counts',
				args: { groupBy },
				conferenceId,
				fn: async () => {
					const problem = countGroupingProblem(groupBy);
					if (problem) throw new McpRefusal(problem);
					// Unredacted on purpose: only the counts leave this function, thresholded.
					const document = parse(COUNT_QUERY);
					const { rows, complete } = await allParticipantRows({
						conferenceId,
						read: async (variables) =>
							countDataSchema.parse(await runUnredacted({ event: call.event, document, variables }))
								.conferenceParticipants
					});
					const counts = participantCounts({ rows, groupBy });
					return complete ? counts : { ...counts, note: INCOMPLETE };
				}
			})
	);

	server.registerTool(
		'assignment_overview',
		{
			description:
				'Where the assignment of roles stands: every role with its seats and how many hold it, the size of the draft, what needs attention (required applications without a seat, overfilled roles), and a page of the applied delegations and single participants with their wishes and sighting ratings.',
			inputSchema: z.object({
				conferenceId: conferenceIdSchema,
				offset: z.number().int().min(0).default(0),
				limit: z
					.number()
					.int()
					.min(0)
					.max(500)
					.default(50)
					.describe('How many delegations and single participants to list; 0 for the summary only.')
			}),
			annotations: READ_ONLY
		},
		async ({ conferenceId, offset, limit }) =>
			aboutConference({
				call,
				tool: 'assignment_overview',
				args: { offset, limit },
				conferenceId,
				fn: async () => {
					const data = await runFixedQuery({
						event: call.event,
						source: ASSIGNMENT_QUERY,
						variables: { conferenceId }
					});
					return assignmentOverview({
						data: assignmentDataSchema.parse(data),
						offset,
						limit,
						links: createAppLinks({ origin: call.origin, conferenceId })
					});
				}
			})
	);

	server.registerTool(
		'team_todo',
		{
			description:
				'What waits for the user in the conference, as the team\'s overview shows it: possible duplicate accounts, school merges, post possibly lost, the waiting list, mails due or failed, announcement drafts, papers to review, agenda items asking for review help. Each with its count, a label and the URL of the page where it is done, only on pages the user may open with their team roles. A good start for "what should I do today?". Unread messages stay in the app.',
			inputSchema: z.object({ conferenceId: conferenceIdSchema }),
			annotations: READ_ONLY
		},
		async ({ conferenceId }) =>
			aboutConference({
				call,
				tool: 'team_todo',
				args: {},
				conferenceId,
				fn: async () => {
					const teamAccess = await teamAccessIn({ principal: call.principal, conferenceId });
					const access = {
						...teamAccess,
						canSeePaperHub: hasAnyRole({ access: teamAccess, roles: PAPER_ROLES })
					};
					const source = teamTodoQuery(access);
					const data = source
						? await runFixedQuery({ event: call.event, source, variables: { conferenceId } })
						: undefined;
					return teamTodo({
						counts: teamTodoCounts({ data, access }),
						access,
						pageUrl: (path) => new URL(`/dashboard/${conferenceId}/${path}`, call.origin).toString()
					});
				}
			})
	);

	server.registerTool(
		'conference_statistics',
		{
			description:
				"The conference's statistics dashboard, as the team's Statistics page shows it, by blocks: registrations and countdowns, the registrations per day, seats and role popularity, age, countries and schools, diet and gender (small groups read <5), postal documents and payments, papers. Only aggregates. Choose the blocks you need; filter the registrations counted. Figures lag the data by up to `refreshedAt`. Needs any team role.",
			inputSchema: z.object({ conferenceId: conferenceIdSchema, ...statisticsInputSchema.shape }),
			annotations: READ_ONLY
		},
		async ({ conferenceId, blocks, filter }) =>
			aboutConference({
				call,
				tool: 'conference_statistics',
				args: { blocks, filter },
				conferenceId,
				fn: () =>
					runFixedQuery({
						event: call.event,
						source: statisticsQuery({ schema: executableSchema, blocks }),
						variables: { conferenceId, filter }
					})
			})
	);

	server.registerTool(
		'paper_queue',
		{
			description:
				"The papers waiting for a review (SUBMITTED, or REVISED after one), the longest waiting first: each with its committee, agenda item, role, version, how many reviews it had, whether you have a review draft of it, whether other reviewers are already working on it (`othersWorkingOnIt`: their drafts of the current version, since when and last changed, to the hour; nobody named), and its link in the paper hub; plus a summary of the conference's papers by status and of the waiting ones by committee. Filter by committee, agenda item, type, status, role, papers without your draft or papers nobody else is working on. Prefer papers nobody else is working on; before drafting one somebody is, ask the user. Use it to find the next paper to review; `lastReview` marks a resubmission, whose earlier reviews paper_reviews reads. Read the paper itself with graphql_query (paper(id)) and its agenda item with agenda_item_context. Needs paper review (`reviewPapers`) in the conference.",
			inputSchema: z.object({
				conferenceId: conferenceIdSchema,
				filter: paperQueueFilterSchema.optional(),
				offset: z.number().int().min(0).default(0),
				limit: z.number().int().min(1).max(200).default(20)
			}),
			annotations: READ_ONLY
		},
		async ({ conferenceId, filter, offset, limit }) =>
			aboutConference({
				call,
				tool: 'paper_queue',
				args: { filter, offset, limit },
				conferenceId,
				fn: async () => {
					const data = await runFixedQuery({
						event: call.event,
						source: PAPER_QUEUE_QUERY,
						variables: { conferenceId }
					});
					return paperQueue({
						data: paperQueueDataSchema.parse(data),
						filter: filter ?? {},
						offset,
						limit,
						links: createAppLinks({ origin: call.origin, conferenceId })
					});
				}
			})
	);

	server.registerTool(
		'paper_reviews',
		{
			description:
				"A paper's history: its versions oldest first, each with its reviews - when, the status before and after, whether you wrote it, whether it went out under a team name (`publishedAs`) - and what each review said, as Markdown, with the names the reviewer greets or signs with replaced by [redacted]. Read it before reviewing a resubmitted paper (REVISED, or `lastReview` in paper_queue) to check whether the new version answers what was asked for. Reviews of other papers are readable with graphql_query (`PaperReview.maskedComments`). Needs paper review (`reviewPapers`) in the conference.",
			inputSchema: z.object({
				conferenceId: conferenceIdSchema,
				paperId: z.string().min(1).describe('The paper (paper_queue answers its paperId).')
			}),
			annotations: READ_ONLY
		},
		async ({ conferenceId, paperId }) =>
			aboutConference({
				call,
				tool: 'paper_reviews',
				args: { paperId },
				conferenceId,
				fn: async () => {
					const data = await runFixedQuery({
						event: call.event,
						source: PAPER_REVIEWS_QUERY,
						variables: { paperId }
					});
					const answer = paperReviews({
						data: paperReviewsDataSchema.parse(data),
						userId: call.principal.userId,
						links: createAppLinks({ origin: call.origin, conferenceId })
					});
					if (!answer) {
						throw new McpRefusal('No such paper in this conference, or you may not read it.');
					}
					return answer;
				}
			})
	);

	server.registerTool(
		'review_snippets',
		{
			description:
				'The user\'s own text blocks for paper reviews that they let AI assistants read, by name: each as Markdown with its {{placeholders}}. Others they keep to themselves never show. Use them in reviews you prepare for the user: a snippet named like a closing ("Signatur", "Grußformel") ends their reviews, the others are their standard paragraphs, to keep in their wording. Empty when they let AI assistants read none. Needs paper review (`reviewPapers`) in the conference.',
			inputSchema: z.object({ conferenceId: conferenceIdSchema }),
			annotations: READ_ONLY
		},
		async ({ conferenceId }) =>
			aboutConference({
				call,
				tool: 'review_snippets',
				args: {},
				conferenceId,
				fn: async () => {
					const access = await teamAccessIn({ principal: call.principal, conferenceId });
					if (!hasAnyRole({ access, roles: PAPER_ROLES })) {
						throw new McpRefusal(
							'Review snippets need paper review (reviewPapers) in this conference.'
						);
					}
					const data = await runFixedQuery({
						event: call.event,
						source: REVIEW_SNIPPETS_QUERY,
						variables: {}
					});
					return reviewSnippets({
						data: reviewSnippetsDataSchema.parse(data),
						links: createAppLinks({ origin: call.origin, conferenceId })
					});
				}
			})
	);

	server.registerTool(
		'agenda_item_context',
		{
			description:
				'What a paper on an agenda item is judged against: the agenda item (title, teaser, committee), its points for discussion (`discussionPoints`; `discussionPointsSource` says whether they are the agenda item\'s own or were read from the committee text\'s "Punkte zur Diskussion" section, or that there are none) and its published committee text (the published version of its guide page as Markdown, with a link to the PDF; null while nothing is published). A paper names its agenda item as `agendaItemId`. Needs paper review (`reviewPapers`) or guide editing in the conference.',
			inputSchema: z.object({
				conferenceId: conferenceIdSchema,
				agendaItemId: z.string().min(1).describe("The agenda item (a paper's agendaItemId).")
			}),
			annotations: READ_ONLY
		},
		async ({ conferenceId, agendaItemId }) =>
			aboutConference({
				call,
				tool: 'agenda_item_context',
				args: { agendaItemId },
				conferenceId,
				fn: async () => {
					const data = await runFixedQuery({
						event: call.event,
						source: AGENDA_ITEM_QUERY,
						variables: { agendaItemId }
					});
					return agendaItemContext(agendaItemDataSchema.parse(data));
				}
			})
	);

	server.registerTool(
		'agenda_item_papers',
		{
			description:
				"The papers delegates can read on an agenda item (every submitted one, position and working papers alike), each with its role, the role's UN regional group, region and subregion, its status and version, a read link to the view participants open (`readUrl`, fit for feedback) and the review link. With `relatedTo` (the paper you review) that paper is left out and each other paper says whether its role is a neighbour, in the same subregion or in the same regional group (`relation`), closest first. `textOf` adds the latest text of up to ten papers: list first, then ask for the candidates' texts. `messagingEnabled` says whether delegations can write each other in the app. Use it to find delegations with comparable positions. Needs paper review (`reviewPapers`) in the conference.",
			inputSchema: z.object({
				conferenceId: conferenceIdSchema,
				agendaItemId: z.string().min(1).describe("The agenda item (a paper's agendaItemId)."),
				...agendaItemPapersInputSchema.shape
			}),
			annotations: READ_ONLY
		},
		async ({ conferenceId, agendaItemId, relatedTo, textOf }) =>
			aboutConference({
				call,
				tool: 'agenda_item_papers',
				args: { agendaItemId, relatedTo, textOf },
				conferenceId,
				fn: async () => {
					const data = await runFixedQuery({
						event: call.event,
						source: AGENDA_ITEM_PAPERS_QUERY,
						variables: { agendaItemId, conferenceId }
					});
					const answer = agendaItemPapers({
						data: agendaItemPapersDataSchema.parse(data),
						input: { relatedTo, textOf },
						links: createAppLinks({ origin: call.origin, conferenceId })
					});
					if (!answer) {
						throw new McpRefusal('No such agenda item in this conference, or you may not read it.');
					}
					return answer;
				}
			})
	);
}

/** Runs an assistant's query: one read-only operation, checked, then executed and redacted. */
function runQuery({
	event,
	query,
	variables
}: {
	event: RequestEvent;
	query: string;
	variables: Record<string, unknown>;
}) {
	const { document, operation } = checkedQuery({
		schema: executableSchema,
		query,
		variables,
		validateDocument: (candidate) => validationProblems(candidate)
	});
	return runRedacted({ event, document, operation, variables });
}

/** Runs one of the task tools' own queries, checked and redacted like any other. */
function runFixedQuery({
	event,
	source,
	variables
}: {
	event: RequestEvent;
	source: string;
	variables: Record<string, unknown>;
}) {
	const { document, operation } = checkedQuery({
		schema: executableSchema,
		query: source,
		variables
	});
	return runRedacted({ event, document, operation, variables });
}

/**
 * Reads every participant row of the conference a page at a time, through `read` (redacted or
 * not), up to `MAX_PARTICIPANT_ROWS`; `complete` says whether that was all of them.
 */
async function allParticipantRows<Row>({
	conferenceId,
	read
}: {
	conferenceId: string;
	read: (variables: Record<string, unknown>) => Promise<Row[]>;
}) {
	const rows: Row[] = [];
	for (let offset = 0; offset < MAX_PARTICIPANT_ROWS; offset += PAGE_SIZE) {
		const page = await read({ conferenceId, limit: PAGE_SIZE, offset });
		rows.push(...page);
		if (page.length < PAGE_SIZE) return { rows, complete: true };
	}
	return { rows, complete: false };
}

/** Said along an answer computed over the first `MAX_PARTICIPANT_ROWS` participants only. */
const INCOMPLETE = `Only the first ${MAX_PARTICIPANT_ROWS} participants were read; counts cover those.`;

/** Runs a call of a mutation tool: a preview while it needs confirming, else the mutation. */
function callMutationTool({
	call,
	tool,
	input
}: {
	call: ToolCall;
	tool: MutationTool;
	input: unknown;
}) {
	const { conferenceId, args, confirmed } = mutationInput(input);
	return aboutConference({
		call,
		tool: tool.name,
		args,
		conferenceId,
		fn: async () => {
			if (needsConfirmation({ tool, args }) && !confirmed) return previewOf({ tool, args });
			const { document, operation, variables } = mutationOperation({ tool, args, conferenceId });
			return runRedacted({ event: call.event, document, operation, variables });
		}
	});
}

function registerMutationTools({
	server,
	call,
	schema
}: {
	server: McpServer;
	call: ToolCall;
	schema: GraphQLSchema;
}) {
	const { tools, problems } = mutationToolsOf({ schema, annotations: mcpAnnotations });
	for (const problem of problems) logger.error('An MCP tool cannot be offered', { problem });
	for (const tool of tools) {
		server.registerTool(
			tool.name,
			{
				description: tool.description,
				inputSchema: fromJsonSchema(tool.inputSchema),
				annotations: toolAnnotations(tool)
			},
			(input) => callMutationTool({ call, tool, input })
		);
	}
}

/** The skills worth offering: none when there are none to offer. */
function offeredSkills(skills: SkillSnapshot | undefined) {
	return skills?.entries.length ? skills : undefined;
}

/** The server's instructions, naming the skills offered. */
function instructionsWith(skills: SkillSnapshot | undefined) {
	return INSTRUCTIONS + skillInstructions(skills?.entries ?? []);
}

/** A fresh MCP server for one request of `principal`. */
export function createMcpServer({
	event,
	principal,
	clientId,
	origin,
	skills
}: {
	event: RequestEvent;
	principal: McpPrincipal;
	clientId: string | undefined;
	/** The app's origin, which links into the app and its manual point at. */
	origin: string;
	/** The skills to offer (`skills.ts`); none when undefined. */
	skills: SkillSnapshot | undefined;
}) {
	const offered = offeredSkills(skills);
	const server = new McpServer(
		{ name: 'munify-delegator', version: '1.0.0' },
		{ instructions: instructionsWith(offered) }
	);
	const call: ToolCall = { event, principal, clientId, origin };
	if (offered) registerSkills({ server, skills: offered });
	registerReadTools({ server, call });
	registerManualTools({ server, origin });
	registerFindPageTool({ server, call, origin });
	registerMutationTools({ server, call, schema: executableSchema });
	return server;
}
