import { describe, expect, it } from 'vitest';
import { dayLabel } from './shipmentLabels';

describe('dayLabel', () => {
	it('shows the UTC day whatever the time zone', () => {
		expect(dayLabel('2026-11-03', 'de')).toBe('03.11.');
		expect(dayLabel('2026-11-03', 'en-GB')).toBe('03/11');
	});
});
