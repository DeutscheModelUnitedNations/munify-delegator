import { describe, expect, it } from 'vitest';
import { waitingFor } from './waitingRules';

const at = (iso: string) => new Date(iso);
const now = at('2026-12-01T12:00:00Z');

describe('waitingFor', () => {
	const inboxes = [
		{ key: 'old', writtenAt: at('2026-12-01T11:00:00Z') },
		{ key: 'fresh', writtenAt: at('2026-12-01T11:55:00Z') }
	];
	const groups = [
		{ key: 'mine', teamMemberId: 'tm1', writtenAt: at('2026-12-01T11:00:00Z') },
		{ key: 'other', teamMemberId: 'tm2', writtenAt: at('2026-12-01T11:00:00Z') },
		{ key: 'mine-fresh', teamMemberId: 'tm1', writtenAt: at('2026-12-01T11:59:00Z') }
	];

	it("keeps what waited the member's delay, and only their own groups", () => {
		const member = { id: 'tm1', schedule: { delayMinutes: 15 } };
		const due = waitingFor({ member, inboxes, groups, now });
		expect(due.inboxes.map((one) => one.key)).toEqual(['old']);
		expect(due.groups.map((one) => one.key)).toEqual(['mine']);
	});

	it('keeps everything unread for a member without a delay', () => {
		const member = { id: 'tm1', schedule: { delayMinutes: 0 } };
		const due = waitingFor({ member, inboxes, groups, now });
		expect(due.inboxes.map((one) => one.key)).toEqual(['old', 'fresh']);
		expect(due.groups.map((one) => one.key)).toEqual(['mine', 'mine-fresh']);
	});
});
