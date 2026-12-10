import { describe, expect, it } from 'vitest';
import { m } from '#lib/paraglide/messages';
import {
	SIGN_BUTTON_LABEL_MAX_LENGTH,
	signButtonLabelOf,
	signButtonLabelSchema,
	storedSignButtonLabel
} from './signButtonLabel';

describe('signButtonLabelOf', () => {
	it('shows the conference’s own label', () => {
		expect(signButtonLabelOf('Zahlungspflichtig anmelden')).toBe('Zahlungspflichtig anmelden');
	});

	it('falls back to the translated default when none is set', () => {
		expect(signButtonLabelOf(null)).toBe(m.documentSignBinding());
		expect(signButtonLabelOf(undefined)).toBe(m.documentSignBinding());
		expect(signButtonLabelOf('   ')).toBe(m.documentSignBinding());
	});
});

describe('storedSignButtonLabel', () => {
	it('trims a label', () => {
		expect(storedSignButtonLabel('  Anmelden ')).toBe('Anmelden');
	});

	it('clears an empty label', () => {
		expect(storedSignButtonLabel('')).toBeNull();
		expect(storedSignButtonLabel('  ')).toBeNull();
		expect(storedSignButtonLabel(null)).toBeNull();
	});

	it('leaves the column alone when the label is left out', () => {
		expect(storedSignButtonLabel(undefined)).toBeUndefined();
	});
});

describe('signButtonLabelSchema', () => {
	it('takes a label up to the limit, counted without surrounding spaces', () => {
		const label = 'x'.repeat(SIGN_BUTTON_LABEL_MAX_LENGTH);
		expect(signButtonLabelSchema.safeParse(`  ${label}  `).success).toBe(true);
	});

	it('refuses a longer label', () => {
		const result = signButtonLabelSchema.safeParse('x'.repeat(SIGN_BUTTON_LABEL_MAX_LENGTH + 1));
		expect(result.success).toBe(false);
		expect(result.error?.issues[0]?.message).toBe(
			m.signButtonLabelTooLong({ max: SIGN_BUTTON_LABEL_MAX_LENGTH })
		);
	});

	it('takes an empty label, which means the default', () => {
		expect(signButtonLabelSchema.safeParse('').success).toBe(true);
	});
});
