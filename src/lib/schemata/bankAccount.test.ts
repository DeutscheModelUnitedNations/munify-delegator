import { describe, expect, test } from 'vitest';
import { bicSchema, ibanSchema } from './bankAccount';

describe('ibanSchema', () => {
	test.each([
		'DE89370400440532013000',
		'DE89 3704 0044 0532 0130 00',
		'AT611904300234573201',
		'CH9300762011623852957',
		'NL91ABNA0417164300',
		'GB29NWBK60161331926819',
		'FR1420041010050500013M02606'
	])('takes %s', (iban) => {
		expect(ibanSchema().safeParse(iban).success).toBe(true);
	});

	test.each(['DE89370400440532013001', 'DE8937040044053201300', 'XX89370400440532013000', ''])(
		'refuses %s',
		(iban) => {
			expect(ibanSchema().safeParse(iban).success).toBe(false);
		}
	);
});

describe('bicSchema', () => {
	test.each(['COBADEFF', 'COBADEFFXXX', 'COBA DE FF XXX', 'RZOOAT2L'])('takes %s', (bic) => {
		expect(bicSchema().safeParse(bic).success).toBe(true);
	});

	test.each(['COBADEF', 'COBAZZFFXXX', 'COBADEFFXX', ''])('refuses %s', (bic) => {
		expect(bicSchema().safeParse(bic).success).toBe(false);
	});
});
