import { client } from '#lib/api/rumbleClient/client';
import { m } from '#lib/paraglide/messages';
import BadgeCell from '#lib/components/dataGrid/cells/BadgeCell.svelte';
import { cellOf, defineColumns, type GridColumn } from '#lib/components/dataGrid/gridColumn';
import {
	committeeColumnId,
	COMMITTEE_FUNCTIONS,
	committeeFunctionOf,
	functionKey,
	roleSupportColumnId,
	TEAM_FUNCTION_COLUMNS,
	TEAM_MEMBERS_COLUMNS,
	teamMembersColumnsOf,
	TRUSTED_PERSON_KEY,
	type CommitteeFunction
} from '#lib/dataGrid/tables/teamMembers';
import { translateTeamRole } from '#lib/utils/enumTranslations';
import CommitteeFunctionCell from './CommitteeFunctionCell.svelte';
import FunctionsSummaryCell from './FunctionsSummaryCell.svelte';
import FunctionToggle from './FunctionToggle.svelte';
import { heldFunctionId } from './heldFunction';
import type { TeamMemberRow } from './teamMemberRows';
import TeamRoleCell from './TeamRoleCell.svelte';

/** The committees and custom roles of the conference, which the function columns are made of. */
export interface FunctionColumnTargets {
	committees: readonly { id: string; abbreviation: string; name: string }[];
	roles: readonly { id: string; name: string | null }[];
}

type Column = GridColumn<TeamMemberRow>;

const COMMITTEE_FUNCTION_LABELS: Record<CommitteeFunction, () => string> = {
	CHAIR: m.teamFunctionChair,
	CHAIR_CONSULTANT: m.teamFunctionChairAndConsultant,
	CONSULTANT: m.teamFunctionConsultant
};

function committeeFunctionLabel(value: string) {
	const known = COMMITTEE_FUNCTIONS.find((candidate) => candidate === value);
	return known ? COMMITTEE_FUNCTION_LABELS[known]() : value;
}

const roleName = (role: { name: string | null }) => role.name ?? m.chatUnknownRole();

/** How each function the conference hands out reads as a badge, by its key, in their order. */
function functionBadges({ committees, roles }: FunctionColumnTargets) {
	const badges = new Map<string, { label: string; variant: string }>([
		[TRUSTED_PERSON_KEY, { label: m.chatInboxTrustedPerson(), variant: 'badge-secondary' }]
	]);
	for (const committee of committees) {
		const kinds = [
			{ kind: 'CHAIR', fn: m.teamFunctionChair(), variant: 'badge-primary' },
			{ kind: 'CONSULTANT', fn: m.teamFunctionConsultant(), variant: 'badge-info' }
		];
		for (const { kind, fn, variant } of kinds) {
			badges.set(functionKey({ kind, committeeId: committee.id }), {
				label: m.teamFunctionCommitteeBadge({ committee: committee.abbreviation, function: fn }),
				variant
			});
		}
	}
	for (const role of roles) {
		badges.set(functionKey({ kind: 'ROLE_SUPPORT', roleId: role.id }), {
			label: roleName(role),
			variant: 'badge-accent'
		});
	}
	return badges;
}

/** The columns of the functions, which show together (`TEAM_FUNCTION_COLUMNS`) when asked for. */
function functionColumns(
	targets: FunctionColumnTargets
): Record<string, Omit<Column, 'id' | 'type'>> {
	const group = m.teamFunctionsColumn();
	const asFunction = { group, defaultVisible: false, visibilityGroup: TEAM_FUNCTION_COLUMNS };
	const columns: Record<string, Omit<Column, 'id' | 'type'>> = {};
	for (const committee of targets.committees) {
		columns[committeeColumnId(committee.id)] = {
			...asFunction,
			label: committee.abbreviation,
			description: m.teamFunctionCommitteeColumnDescription({ committee: committee.name }),
			size: 210,
			optionLabel: committeeFunctionLabel,
			value: (row) => committeeFunctionOf({ keys: row.functions, committeeId: committee.id }),
			cell: (row) =>
				cellOf({
					component: CommitteeFunctionCell,
					props: { teamMemberId: row.id, committee, functions: row.heldFunctions }
				})
		};
	}
	for (const role of targets.roles) {
		const label = roleName(role);
		columns[roleSupportColumnId(role.id)] = {
			...asFunction,
			label,
			description: m.teamFunctionRoleColumnDescription({ role: label }),
			size: 170,
			align: 'center',
			value: (row) =>
				row.functions.includes(functionKey({ kind: 'ROLE_SUPPORT', roleId: role.id })),
			cell: (row) =>
				cellOf({
					component: FunctionToggle,
					props: {
						compact: true,
						teamMemberId: row.id,
						kind: 'ROLE_SUPPORT',
						roleId: role.id,
						heldId: heldFunctionId({
							functions: row.heldFunctions,
							kind: 'ROLE_SUPPORT',
							committeeId: null,
							roleId: role.id
						}),
						label: m.chatInboxRoleSupport({ role: label })
					}
				})
		};
	}
	return columns;
}

/**
 * The team table's columns: the API's metadata (`TEAM_MEMBERS_COLUMNS`, with the conference's
 * function columns: `teamMembersColumnsOf`) with labels and cells.
 */
export function teamMemberColumns(targets: FunctionColumnTargets): Column[] {
	const badges = functionBadges(targets);
	const shared = defineColumns<TeamMemberRow, (typeof TEAM_MEMBERS_COLUMNS)[number]>({
		metas: TEAM_MEMBERS_COLUMNS,
		extras: {
			family_name: { label: m.familyName(), alwaysVisible: true, value: (row) => row.family_name },
			given_name: { label: m.givenName(), value: (row) => row.given_name },
			email: { label: m.email(), size: 240, value: (row) => row.email },
			phone: { label: m.phone(), defaultVisible: false, value: (row) => row.phone },
			role: {
				label: m.role(),
				size: 200,
				optionLabel: translateTeamRole,
				value: (row) => row.role,
				cell: (row) =>
					cellOf({
						component: TeamRoleCell,
						props: {
							role: row.role,
							onChange: (role) =>
								Promise.resolve(
									client.mutate.updateTeamMemberRole({ __args: { id: row.id, role }, role: true })
								)
						}
					}),
				exportValue: (row) => translateTeamRole(row.role)
			},
			profileComplete: {
				label: m.profileStatus(),
				value: (row) => row.profileComplete,
				cell: (row) =>
					row.profileComplete
						? cellOf({
								component: BadgeCell,
								props: { label: m.complete(), variant: 'badge-success' }
							})
						: cellOf({
								component: BadgeCell,
								props: {
									label: m.incomplete(),
									variant: 'badge-warning',
									title: m.profileIncompleteHint()
								}
							}),
				exportValue: (row) => (row.profileComplete ? m.complete() : m.incomplete())
			},
			joinedAt: {
				label: m.dataGridJoinedTeam(),
				defaultVisible: false,
				value: (row) => row.joinedAt
			},
			functions: {
				label: m.teamFunctionsColumn(),
				description: m.teamFunctionsColumnDescription(),
				group: m.teamFunctionsColumn(),
				defaultVisible: false,
				size: 260,
				optionLabel: (key) => badges.get(key)?.label ?? key,
				value: (row) => row.functions,
				cell: (row) =>
					cellOf({
						component: FunctionsSummaryCell,
						props: {
							badges: [...badges].flatMap(([key, badge]) =>
								row.functions.includes(key) ? [{ key, ...badge }] : []
							)
						}
					})
			},
			trustedPerson: {
				label: m.chatInboxTrustedPerson(),
				group: m.teamFunctionsColumn(),
				defaultVisible: false,
				visibilityGroup: TEAM_FUNCTION_COLUMNS,
				size: 190,
				align: 'center',
				value: (row) => row.functions.includes(TRUSTED_PERSON_KEY),
				cell: (row) =>
					cellOf({
						component: FunctionToggle,
						props: {
							compact: true,
							teamMemberId: row.id,
							kind: 'TRUSTED_PERSON',
							heldId: heldFunctionId({
								functions: row.heldFunctions,
								kind: 'TRUSTED_PERSON',
								committeeId: null
							}),
							label: m.chatInboxTrustedPerson()
						}
					})
			}
		}
	});
	const sharedById = new Map(shared.map((column) => [column.id, column]));
	const dynamic = functionColumns(targets);
	// the metadata the API uses, so the options of the functions column are the conference's
	return teamMembersColumnsOf(targets).flatMap((meta) => {
		const extras = sharedById.get(meta.id) ?? (Object.hasOwn(dynamic, meta.id) && dynamic[meta.id]);
		return extras ? [{ ...extras, ...meta }] : [];
	});
}
