import IBAN from 'iban';
import validator from 'validator';
import { z } from 'zod';
import { m } from '#lib/paraglide/messages';

/** Any country's IBAN, with or without spaces (length, layout and check digits per country). */
export function ibanSchema() {
	return z
		.string()
		.refine((iban) => IBAN.isValid(iban), { error: () => m.pleaseEnterAValidIBAN() });
}

/** A BIC of 8 or 11 characters, spaces allowed. */
export function bicSchema() {
	return z.string().refine((bic) => validator.isBIC(bic.replace(/\s/g, '')), {
		error: () => m.pleaseEnterAValidBIC()
	});
}
