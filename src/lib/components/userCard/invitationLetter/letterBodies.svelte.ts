import type { LetterKind } from '#lib/helpers/letterKinds';

type LetterTexts = {
	kind: LetterKind;
	locale: string;
	template?: string | null;
	generated: string;
};

/** Which text: a kind of letter in one language. */
export type LetterTextKey = { kind: LetterKind; locale: string };

const keyOf = ({ kind, locale }: LetterTextKey) => `${kind}:${locale}`;

/**
 * The text after the people table per kind of letter and language, as the letter dialog edits
 * it: each starts from the conference's template, else the generated text. Only an edited text
 * is sent with the letter (`bodyFor`); otherwise the API words it itself, for the people then
 * ticked.
 */
export function createLetterBodies(texts: readonly LetterTexts[]) {
	const generated: Record<string, string> = Object.fromEntries(
		texts.map((entry) => [keyOf(entry), entry.generated])
	);
	const templates = $state<Record<string, string | null>>(
		Object.fromEntries(texts.map((entry) => [keyOf(entry), entry.template ?? null]))
	);
	const written = $state<Record<string, string>>({});

	const start = (key: LetterTextKey) => templates[keyOf(key)] ?? generated[keyOf(key)] ?? '';
	const text = (key: LetterTextKey) => written[keyOf(key)] ?? start(key);

	return {
		text,
		template: (key: LetterTextKey) => templates[keyOf(key)] ?? null,
		edited: (key: LetterTextKey) => text(key) !== start(key),
		write({ text: value, ...key }: LetterTextKey & { text: string }) {
			written[keyOf(key)] = value;
		},
		useGenerated(key: LetterTextKey) {
			written[keyOf(key)] = generated[keyOf(key)] ?? '';
		},
		/** After saving or deleting the template: the dialog then shows what it stores. */
		templateStored({ body, ...key }: LetterTextKey & { body: string | null }) {
			templates[keyOf(key)] = body?.trim() ? body : null;
			delete written[keyOf(key)];
		},
		/** What the letter is sent with: the text only when edited for it. */
		bodyFor(key: LetterTextKey) {
			return text(key) !== start(key) ? text(key) : undefined;
		}
	};
}

export type LetterBodies = ReturnType<typeof createLetterBodies>;
