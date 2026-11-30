import { describe, expect, it } from 'vitest';
import { dayLabel } from './shipmentLabels';

describe('dayLabel', () => {
	it('shows the UTC day whatever the time zone', () => {
		expect(dayLabel(new Date('2026-11-03T00:00:00Z'), 'de')).toBe('03.11.');
		expect(dayLabel(new Date('2026-11-03T00:00:00Z'), 'en-GB')).toBe('03/11');
	});
});
