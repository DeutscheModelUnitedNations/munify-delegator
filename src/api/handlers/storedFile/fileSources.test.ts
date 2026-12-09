import { describe, expect, test } from 'vitest';
import { fileClaimable, findFileSource, formatMegabytes, uploadArgsSchema } from './fileSources';
import { rolesWithTeamPermission } from '#lib/helpers/teamRoles';

describe('findFileSource', () => {
	test('maps a route to its column, purpose, limits and caching', () => {
		expect(findFileSource({ kind: 'conference', field: 'logo' })).toMatchObject({
			kind: 'conference',
			field: 'logo',
			purpose: 'conference/logo',
			column: 'logoFileId',
			permission: 'manageConference'
		});
		expect(findFileSource({ kind: 'conference', field: 'certificate' })).toMatchObject({
			mimeTypes: ['application/pdf']
		});
		expect(findFileSource({ kind: 'resolution', field: 'content' })?.column).toBe('fileId');
	});

	test('lets the content roles upload templates, but only project management the pictures', () => {
		expect(findFileSource({ kind: 'conference', field: 'certificate' })?.permission).toBe(
			'editConferenceContent'
		);
		expect(rolesWithTeamPermission('editConferenceContent')).toContain('CONTENT_LEAD');
		expect(findFileSource({ kind: 'conference', field: 'emblem' })?.permission).toBe(
			'manageConference'
		);
		expect(rolesWithTeamPermission('manageConference')).not.toContain('CONTENT_LEAD');
	});

	test('does not serve anything that is not listed', () => {
		expect(findFileSource({ kind: 'user', field: 'avatar' })).toBeUndefined();
		expect(findFileSource({ kind: 'conference', field: 'iban' })).toBeUndefined();
		expect(findFileSource({ kind: 'conference', field: 'constructor' })).toBeUndefined();
		expect(findFileSource({ kind: 'constructor', field: 'logo' })).toBeUndefined();
	});
});

describe('uploadArgsSchema', () => {
	const contract = {
		conferenceId: 'c1',
		kind: 'conference',
		field: 'certificate',
		fileName: ' certificate.pdf ',
		mimeType: 'application/pdf',
		size: 1000
	};

	test('hands over the field and the file to record', () => {
		const parsed = uploadArgsSchema.parse(contract);
		expect(parsed.conferenceId).toBe('c1');
		expect(parsed.source).toMatchObject({ purpose: 'conference/certificate' });
		expect(parsed.file).toEqual({
			fileName: 'certificate.pdf',
			mimeType: 'application/pdf',
			size: 1000
		});
		expect(uploadArgsSchema.parse({ ...contract, fileName: '  ' }).file.fileName).toBeNull();
	});

	test('refuses a field without files, a type it does not take, an empty or too large file', () => {
		for (const args of [
			{ ...contract, field: 'iban' },
			{ ...contract, mimeType: 'image/png' },
			{ ...contract, size: 0 },
			{ ...contract, size: 10_000_001 }
		]) {
			expect(uploadArgsSchema.safeParse(args).success).toBe(false);
		}
	});
});

describe('formatMegabytes', () => {
	test('rounds to a tenth', () => {
		expect(formatMegabytes(10_000_000)).toBe('10 MB');
		expect(formatMegabytes(1_250_000)).toBe('1.3 MB');
	});
});

describe('fileClaimable', () => {
	const file = {
		key: 'conferences/c1/conference/logo/f1',
		purpose: 'conference/logo',
		uploadedById: 'u1'
	};
	const claim = { file, purpose: 'conference/logo', userId: 'u1', conferenceId: 'c1' };

	test("takes the caller's own upload for that field of that conference", () => {
		expect(fileClaimable(claim)).toBe(true);
	});

	test('refuses other uploaders, fields, conferences and unknown files', () => {
		expect(fileClaimable({ ...claim, userId: 'u2' })).toBe(false);
		expect(fileClaimable({ ...claim, purpose: 'conference/emblem' })).toBe(false);
		expect(fileClaimable({ ...claim, conferenceId: 'c2' })).toBe(false);
		expect(fileClaimable({ ...claim, file: undefined })).toBe(false);
		expect(fileClaimable({ ...claim, purpose: undefined })).toBe(false);
	});
});
