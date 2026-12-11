import { createHash } from 'node:crypto';
import { faker } from '@faker-js/faker';
import { devEmail, type DevAccountSub } from '../seed-data/devAccounts';
import { makeSeedTeamMember } from '../seed-data/teamMember';
import { snippetDocument, snippetLinesDocument } from '../seed-data/content';
import type * as schema from '../schema';
import type { SeedBatch } from './batch';
import type { ConferenceSeed } from './context';
import { invitationTokens } from './plans';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Each team persona's role, the same in every conference. */
const TEAM_PERSONAS: [DevAccountSub, (typeof schema.teamMember.$inferInsert)['role']][] = [
	['dev-team-pm', 'PROJECT_MANAGEMENT'],
	['dev-team-care', 'PARTICIPANT_CARE'],
	['dev-team-coordinator', 'TEAM_COORDINATOR'],
	['dev-team-content-lead', 'CONTENT_LEAD'],
	['dev-team-reviewer', 'REVIEWER'],
	['dev-team-member', 'MEMBER']
];

/** Conferences where a mixed account sits on the team instead of taking part. */
const MIXED_TEAM_CONFERENCES: ConferenceSeed['plan']['key'][] = [
	'registration',
	'closed',
	'active'
];

/** As `invitationToken.ts` stores it: only the SHA-256 of the token the link carries. */
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

/** The id of a team persona's membership in the conference, for what points at it (their committee functions). */
export function teamMemberId({ cs, userId }: { cs: ConferenceSeed; userId: DevAccountSub }) {
	return cs.rowId(`team-${userId}`);
}

export function addTeam(cs: ConferenceSeed) {
	for (const [userId, role] of TEAM_PERSONAS) {
		cs.batch.teamMember.push({
			id: teamMemberId({ cs, userId }),
			conferenceId: cs.id,
			userId,
			role
		});
	}
	if (MIXED_TEAM_CONFERENCES.includes(cs.plan.key)) {
		cs.batch.teamMember.push({ conferenceId: cs.id, userId: 'dev-mixed-team', role: 'MEMBER' });
	}
	for (let index = 0; index < cs.plan.crowd.team; index++) {
		cs.batch.teamMember.push(
			makeSeedTeamMember({ conferenceId: cs.id, userId: cs.world.crowdUser({ kind: 'team' }) })
		);
	}

	if (!cs.plan.with.invitations) return;

	const now = Date.now();
	const invitation = ({
		token,
		email,
		state
	}: {
		token: string;
		email: string;
		state: { expiresInDays: number; usedBy?: DevAccountSub; revoked?: boolean };
	}) => {
		const createdAt = new Date(now - 3 * DAY_MS);
		cs.batch.teamMemberInvitation.push({
			conferenceId: cs.id,
			email,
			role: state.usedBy ? 'MEMBER' : faker.helpers.arrayElement(['REVIEWER', 'MEMBER'] as const),
			token: hashToken(token),
			createdAt,
			expiresAt: new Date(now + state.expiresInDays * DAY_MS),
			usedAt: state.usedBy ? new Date(now - 2 * DAY_MS) : null,
			acceptedById: state.usedBy ?? null,
			revokedAt: state.revoked ? new Date(now - DAY_MS) : null,
			invitedById: 'dev-team-pm'
		});
	};
	invitation({
		token: invitationTokens.pending,
		email: devEmail('dev-team-invitee'),
		state: { expiresInDays: 4 }
	});
	invitation({
		token: invitationTokens.expired,
		email: 'expired-invitee@delegator.local',
		state: { expiresInDays: -1 }
	});
	invitation({
		token: invitationTokens.revoked,
		email: 'revoked-invitee@delegator.local',
		state: {
			expiresInDays: 4,
			revoked: true
		}
	});
	invitation({
		token: invitationTokens.used,
		email: devEmail('dev-team-member'),
		state: {
			expiresInDays: 4,
			usedBy: 'dev-team-member'
		}
	});
}

/**
 * Saved review snippets, one with placeholders the reviewer fills in on insertion. The reviewer's
 * closing and one standard paragraph are readable by their AI assistant (`aiReadable`), the
 * greeting is not.
 */
export function addReviewerSnippets(batch: SeedBatch) {
	batch.reviewerSnippet.push(
		{
			userId: 'dev-team-reviewer',
			name: 'Begrüßung',
			content: snippetDocument('Liebe Delegation von {{Land}}, vielen Dank für euer Papier!')
		},
		{
			userId: 'dev-team-reviewer',
			name: 'Quellen fehlen',
			content: snippetDocument(
				'Bitte belege deine Aussagen mit Quellen, insbesondere zu {{Thema}}.'
			),
			aiReadable: true
		},
		{
			userId: 'dev-team-reviewer',
			name: 'Signatur',
			content: snippetLinesDocument('Mit freundlichen Grüßen,', 'Dein Vorsitz {{Gremium}}'),
			aiReadable: true
		},
		{
			userId: 'dev-team-pm',
			name: 'Angenommen',
			content: snippetDocument('Das Papier ist angenommen. Viel Erfolg in der Debatte!')
		}
	);
}
