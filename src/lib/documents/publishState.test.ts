import { describe, expect, it } from 'vitest';
import { versionHash } from './fingerprint';
import { draftIsPublished } from './publishState';
import { documentContentSchemaFor, type DocumentContent } from './schema';

const content: DocumentContent = {
	type: 'doc',
	content: [
		{
			type: 'paragraph',
			content: [
				{ type: 'text', text: 'Es gelten die ' },
				{ type: 'documentLink', attrs: { documentId: 'terms', label: 'Bedingungen' } }
			]
		}
	]
};

/** The hash the server stores when it publishes `content` titled "Vertrag" with the terms at `t1`. */
const published = async () =>
	versionHash({
		content: documentContentSchemaFor('REFERENCE').parse(content),
		title: 'Vertrag',
		referencedHashes: ['t1']
	});

describe('draftIsPublished', () => {
	it('holds for the draft the current version was published from', async () => {
		const state = {
			kind: 'REFERENCE' as const,
			title: 'Vertrag',
			content,
			currentHash: await published(),
			referenceHashes: new Map([['terms', 't1']])
		};
		expect(await draftIsPublished(state)).toBe(true);
		// another title, or terms published anew since, make a new version
		expect(await draftIsPublished({ ...state, title: 'Anmeldung' })).toBe(false);
		expect(await draftIsPublished({ ...state, referenceHashes: new Map([['terms', 't2']]) })).toBe(
			false
		);
	});

	it('fails without a version, a publishable draft or a published linked document', async () => {
		const state = {
			kind: 'REFERENCE' as const,
			title: 'Vertrag',
			content,
			currentHash: await published(),
			referenceHashes: new Map([['terms', 't1']])
		};
		expect(await draftIsPublished({ ...state, currentHash: undefined })).toBe(false);
		expect(await draftIsPublished({ ...state, content: { type: 'nope' } })).toBe(false);
		expect(await draftIsPublished({ ...state, referenceHashes: new Map() })).toBe(false);
	});
});
