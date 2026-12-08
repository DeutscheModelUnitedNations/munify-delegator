import { describe, expect, test } from 'vitest';
import {
	EMAIL_GROUPS,
	hasNoSwitch,
	isAlwaysSent,
	isSentOnNewFunction,
	settingsEmailKinds
} from './emailKinds';

describe('settingsEmailKinds', () => {
	test('offers the mails the changed settings can make due', () => {
		expect(settingsEmailKinds(['unlockDocuments', 'title'])).toEqual(['POSTAL_UNLOCKED']);
		expect(settingsEmailKinds(['unlockPayments', 'unlockDocuments'])).toEqual([
			'POSTAL_UNLOCKED',
			'PAYMENT_UNLOCKED'
		]);
	});

	test('names each mail once', () => {
		expect(settingsEmailKinds(['state', 'certificateBasePDF'])).toEqual(['CERTIFICATE_AVAILABLE']);
	});

	test('offers nothing for settings that owe nobody a mail', () => {
		expect(settingsEmailKinds(['title', 'location', 'email:POSTAL_UNLOCKED'])).toEqual([]);
	});
});

describe('the kickoff', () => {
	test('has no switch: it goes out on a new function and by hand', () => {
		expect(isAlwaysSent('TEAM_KICKOFF')).toBe(true);
		expect(hasNoSwitch('TEAM_KICKOFF')).toBe(true);
		expect(isSentOnNewFunction('TEAM_KICKOFF')).toBe(true);
		expect(isSentOnNewFunction('TEAM_WELCOME')).toBe(false);
	});

	test('is listed with the team mails', () => {
		const team = EMAIL_GROUPS.find((group) => group.id === 'team');
		expect(team?.kinds).toContain('TEAM_KICKOFF');
	});
});
