import { describe, expect, it } from 'vitest';
import { FOLLOW_DEFAULTS } from '#lib/helpers/agendaItemSubscriptions';
import { followableItemsOf, newFollowOf } from './agendaItemSubscriptionRules';

const committees = [
	{
		id: 'gv',
		abbreviation: 'GV',
		name: 'Generalversammlung',
		agendaItems: [{ id: 'gv1', title: 'Klima' }]
	},
	{
		id: 'sr',
		abbreviation: 'SR',
		name: 'Sicherheitsrat',
		agendaItems: [
			{ id: 'sr1', title: 'Cyber' },
			{ id: 'sr2', title: 'Sudan' }
		]
	}
];

describe('followableItemsOf', () => {
	it('puts the committees of the own functions first and marks them', () => {
		const items = followableItemsOf({
			committees,
			functions: [
				{ committeeId: 'sr', kind: 'CHAIR' },
				{ committeeId: 'gv', kind: 'OTHER' },
				{ committeeId: null, kind: 'CONSULTANT' }
			],
			subscriptions: []
		});
		expect(items.map((item) => [item.id, item.ownCommittee])).toEqual([
			['sr1', true],
			['sr2', true],
			['gv1', false]
		]);
	});

	it('answers the follow where there is one, the defaults where there is none', () => {
		const items = followableItemsOf({
			committees,
			functions: [],
			subscriptions: [
				{ agendaItemId: 'sr2', email: false, slack: true, digest: false, webhookId: 'w1' }
			]
		});
		expect(items.find((item) => item.id === 'sr2')).toMatchObject({
			committeeAbbreviation: 'SR',
			committeeName: 'Sicherheitsrat',
			following: true,
			email: false,
			slack: true,
			digest: false,
			webhookId: 'w1'
		});
		expect(items.find((item) => item.id === 'gv1')).toMatchObject({
			following: false,
			...FOLLOW_DEFAULTS,
			webhookId: null
		});
	});
});

describe('newFollowOf', () => {
	it('keeps what the change says and fills the rest with the defaults', () => {
		expect(newFollowOf({ slack: !FOLLOW_DEFAULTS.slack, webhookId: 'w1' })).toEqual({
			...FOLLOW_DEFAULTS,
			slack: !FOLLOW_DEFAULTS.slack,
			webhookId: 'w1'
		});
		expect(newFollowOf({ webhookId: null })).toEqual({ ...FOLLOW_DEFAULTS, webhookId: null });
	});
});
