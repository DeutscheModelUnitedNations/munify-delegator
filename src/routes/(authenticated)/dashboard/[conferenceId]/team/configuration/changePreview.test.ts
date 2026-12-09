import { describe, expect, test } from 'vitest';
import { collectConfigChanges, formatValue, groupConfigChanges } from './changePreview';
import { getLocale } from '#lib/paraglide/runtime';
import { m } from '#lib/paraglide/messages';
import { formatFileSize } from '#lib/helpers/fileSize';

const size = (bytes: number) => formatFileSize({ bytes, locale: getLocale() });

type ConferenceState = 'PRE' | 'PARTICIPANT_REGISTRATION' | 'PREPARATION' | 'ACTIVE' | 'POST';

const saved: {
	title: string;
	location: string;
	state: ConferenceState;
	unlockPayments: boolean;
	feeAmount: number;
	startConference: Date;
} = {
	title: 'MUN-SH 2026',
	location: 'Kiel',
	state: 'PRE',
	unlockPayments: false,
	feeAmount: 75,
	startConference: new Date('2026-03-12T09:00:00Z')
};

function collect(
	current: Partial<typeof saved> & Record<string, unknown>,
	tainted: Record<string, unknown> | undefined,
	existingFiles: Record<string, boolean> = {}
) {
	return collectConfigChanges({
		saved,
		current,
		tainted,
		existingFiles
	});
}

describe('collectConfigChanges', () => {
	test('returns nothing when the form was never touched', () => {
		expect(collect({ ...saved, title: 'Changed' }, undefined)).toEqual([]);
	});

	test('only reports fields that superforms marked as tainted', () => {
		const changes = collect(
			{ ...saved, title: 'MUN-SH 2027', location: 'Lübeck' },
			{ title: true }
		);
		expect(changes.map((c) => c.key)).toEqual(['title']);
		expect(changes[0].before).toBe('MUN-SH 2026');
		expect(changes[0].after).toBe('MUN-SH 2027');
		expect(changes[0].group).toBe('general');
	});

	test('the guide switch is a high-impact status change, like the other feature switches', () => {
		const [change] = collect({ ...saved, guidePublished: true }, { guidePublished: true });
		expect(change).toMatchObject({ key: 'guidePublished', group: 'status', highImpact: true });
	});

	test('a paper type switch is a high-impact status change naming the type and the role kind', () => {
		const [change] = collect(
			{ ...saved, nsaIntroductionPapers: true },
			{ nsaIntroductionPapers: true }
		);
		expect(change).toMatchObject({
			key: 'nsaIntroductionPapers',
			group: 'status',
			highImpact: true,
			label: m.paperTypeSettingChange({
				type: m.paperTypeIntroductionPaper(),
				role: m.paperTypesForNonStateActors()
			})
		});
	});

	test('skips a tainted field whose value did not actually change', () => {
		expect(collect({ ...saved }, { title: true })).toEqual([]);
	});

	test('skips a tainted date that was reverted to its original instant', () => {
		// Superforms compares with === , so an equal-but-distinct Date stays tainted.
		const changes = collect(
			{ ...saved, startConference: new Date('2026-03-12T09:00:00Z') },
			{ startConference: true }
		);
		expect(changes).toEqual([]);
	});

	test('ignores tainted entries that superforms reset to undefined', () => {
		expect(collect({ ...saved, title: 'MUN-SH 2027' }, { title: undefined })).toEqual([]);
	});

	test('renders a date-only field from its UTC calendar date, without a time', () => {
		// Date-only fields are stored as UTC midnight; reading them in the browser
		// timezone would move them to the previous day west of UTC.
		const changes = collectConfigChanges({
			saved: { startConference: new Date('2026-03-12T00:00:00.000Z') },
			current: { startConference: new Date('2026-03-19T00:00:00.000Z') },
			tainted: { startConference: true },
			existingFiles: {}
		});
		expect(changes).toHaveLength(1);
		expect(changes[0].before).toContain('12');
		expect(changes[0].after).toContain('19');
		expect(changes[0].before).not.toMatch(/\d{2}:\d{2}/);
	});

	test('renders a datetime field with its wall clock time', () => {
		const changes = collectConfigChanges({
			saved: { applicationDeadline: new Date('2026-03-12T09:00:00.000Z') },
			current: { applicationDeadline: new Date('2026-03-12T11:30:00.000Z') },
			tainted: { applicationDeadline: true },
			existingFiles: {}
		});
		expect(changes).toHaveLength(1);
		expect(changes[0].after).toMatch(/\d{1,2}:\d{2}/);
	});

	test('formats booleans as on/off and marks feature toggles as high impact', () => {
		const changes = collect({ ...saved, unlockPayments: true }, { unlockPayments: true });
		expect(changes).toHaveLength(1);
		expect(changes[0].highImpact).toBe(true);
		expect(changes[0].note).toBeTruthy();
		expect(changes[0].before).not.toBe(changes[0].after);
	});

	test('resolves the conference state to its human readable label', () => {
		const changes = collect({ ...saved, state: 'ACTIVE' }, { state: true });
		expect(changes).toHaveLength(1);
		expect(changes[0].highImpact).toBe(true);
		expect(changes[0].before).not.toBe('PRE');
		expect(changes[0].after).not.toBe('ACTIVE');
	});

	test('marks banking data as high impact', () => {
		const changes = collect({ ...saved, feeAmount: 85 }, { feeAmount: true });
		expect(changes[0].group).toBe('payments');
		expect(changes[0].highImpact).toBe(true);
	});

	test('treats an empty file input as no upload', () => {
		const changes = collect(
			{ ...saved, certificateBasePDF: new File([], '') },
			{ certificateBasePDF: true }
		);
		expect(changes).toEqual([]);
	});

	test('reports a removed image as a change only when one is stored', () => {
		const changes = collect({ ...saved, logo: null }, { logo: true }, { logo: true });
		expect(changes).toHaveLength(1);
		expect(changes[0].isFile).toBe(false);
		expect(changes[0].group).toBe('general');
		expect(collect({ ...saved, logo: null }, { logo: true })).toEqual([]);
	});

	test('reports a picked file as a change and names the existing document', () => {
		const file = new File(['x'.repeat(2048)], 'certificate.pdf');
		const changes = collect(
			{ ...saved, certificateBasePDF: file },
			{ certificateBasePDF: true },
			{
				certificateBasePDF: true
			}
		);
		expect(changes).toHaveLength(1);
		expect(changes[0].isFile).toBe(true);
		expect(changes[0].after).toContain('certificate.pdf');
		expect(changes[0].after).toContain(size(2048));
		expect(changes[0].group).toBe('documents');
	});

	test('treats null, undefined and empty string as the same empty value', () => {
		const changes = collectConfigChanges({
			saved: { linkToTeamWiki: undefined },
			current: { linkToTeamWiki: '' },
			tainted: { linkToTeamWiki: true },
			existingFiles: {}
		});
		expect(changes).toEqual([]);
	});
});

describe('groupConfigChanges', () => {
	test('groups changes by tab and drops empty groups', () => {
		const changes = collect(
			{ ...saved, title: 'MUN-SH 2027', unlockPayments: true, feeAmount: 85 },
			{ title: true, unlockPayments: true, feeAmount: true }
		);
		const groups = groupConfigChanges(changes);
		expect(groups.map((g) => g.key)).toEqual(['general', 'status', 'payments']);
		expect(groups.every((g) => g.changes.length > 0)).toBe(true);
	});
});

describe('collectConfigChanges for files', () => {
	test('labels an upload without a stored document as not set before', () => {
		const changes = collect(
			{ ...saved, certificateBasePDF: new File(['x'], 'tiny.pdf') },
			{ certificateBasePDF: true }
		);
		expect(changes).toHaveLength(1);
		expect(changes[0].before).toBe(formatValue(undefined));
		expect(changes[0].after).toBe(`tiny.pdf (${size(1)})`);
		expect(changes[0].highImpact).toBe(false);
		expect(changes[0].note).toBeUndefined();
	});

	test('reports clearing a text field as a change to not set', () => {
		const changes = collect({ ...saved, location: '' }, { location: true });
		expect(changes).toHaveLength(1);
		expect(changes[0].before).toBe('Kiel');
		expect(changes[0].after).toBe(formatValue(null));
	});
});

describe('formatValue', () => {
	test('shows every empty value, including an empty file input, the same way', () => {
		const notSet = formatValue(undefined);
		expect(notSet).not.toBe('');
		expect(formatValue(null)).toBe(notSet);
		expect(formatValue('')).toBe(notSet);
		expect(formatValue(new File([], ''))).toBe(notSet);
	});

	test('shows booleans as distinct on and off labels', () => {
		expect(formatValue(true)).not.toBe(formatValue(false));
	});

	test('formats dates, numbers and strings', () => {
		const date = new Date('2026-03-12T09:00:00Z');
		expect(formatValue(date)).toBe(date.toLocaleString(getLocale()));
		expect(formatValue(1234.5)).toBe((1234.5).toLocaleString(getLocale()));
		expect(formatValue('Kiel')).toBe('Kiel');
	});

	test('names a file with its size as people read it', () => {
		expect(formatValue(new File(['abc'], 'a.pdf'))).toBe(`a.pdf (${size(3)})`);
		expect(formatValue(new File(['x'.repeat(1536)], 'b.pdf'))).toBe(`b.pdf (${size(1536)})`);
		expect(formatValue(new File(['x'.repeat(2_000_000)], 'c.pdf'))).toBe(
			`c.pdf (${size(2_000_000)})`
		);
		expect(size(2_000_000)).toMatch(/2\s?MB/);
	});

	test('falls back to JSON for anything else', () => {
		expect(formatValue({ a: 1 })).toBe('{"a":1}');
		expect(formatValue(Symbol('s'))).toBe('');
	});
});
