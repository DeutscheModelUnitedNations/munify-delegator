import { describe, expect, test } from 'vitest';
import { base64Bytes, letterFileName } from './letterDownload';

describe('base64Bytes', () => {
	test('decodes what the API sends', () => {
		expect([...base64Bytes(btoa('%PDF'))]).toEqual([0x25, 0x50, 0x44, 0x46]);
	});
});

describe('letterFileName', () => {
	test('names the file after the recipient, without accents or spaces', () => {
		expect(letterFileName({ kind: 'INVITATION', recipientName: 'Zoë Müller-Lüdenscheidt' })).toBe(
			'invitation_letter_Zoe_Muller_Ludenscheidt.pdf'
		);
	});

	test('keeps names in other scripts and falls back without a name', () => {
		expect(letterFileName({ kind: 'REGISTRATION_CONFIRMATION', recipientName: '李 小龍' })).toBe(
			'registration_confirmation_李_小龍.pdf'
		);
		expect(letterFileName({ kind: 'EXEMPTION_REQUEST', recipientName: ' -- ' })).toBe(
			'exemption_request.pdf'
		);
	});
});
