/**
 * What a field stands for beyond its document: a closed list, so features across conferences
 * (nametags, CHASE, the media overview) read answers without knowing a document's fields.
 */
export const MEDIA_FORMS = ['mediaPhoto', 'mediaVideo', 'mediaByDmun', 'mediaByOthers'] as const;

export const MEDIA_PURPOSES = [
	'mediaInternal',
	'mediaDocumentation',
	'mediaPapers',
	'mediaPress',
	'mediaWebsite',
	'mediaSocial',
	'mediaSearch',
	'mediaAdvertising'
] as const;

export const FIELD_MEANINGS = ['termsAccepted', ...MEDIA_FORMS, ...MEDIA_PURPOSES] as const;
export type FieldMeaning = (typeof FIELD_MEANINGS)[number];

const MEDIA_MEANINGS: ReadonlySet<FieldMeaning> = new Set([...MEDIA_FORMS, ...MEDIA_PURPOSES]);

export type MediaConsent = 'ALL' | 'PARTIAL' | 'NONE';

/**
 * The media consent a person gave, from the meanings they agreed to (a ticked checkbox or a
 * chosen option): every media meaning is ALL, none is NONE. Undefined when no signed document
 * asks about media at all.
 */
export function mediaConsentOf({
	asked,
	agreed
}: {
	/** The meanings the person's signed documents ask about. */
	asked: Iterable<FieldMeaning>;
	/** The meanings they agreed to. */
	agreed: Iterable<FieldMeaning>;
}): MediaConsent | undefined {
	const askedMedia = [...asked].filter((meaning) => MEDIA_MEANINGS.has(meaning));
	if (askedMedia.length === 0) return undefined;
	const agreedSet = new Set(agreed);
	const given = askedMedia.filter((meaning) => agreedSet.has(meaning)).length;
	if (given === 0) return 'NONE';
	return given === new Set(askedMedia).size ? 'ALL' : 'PARTIAL';
}
