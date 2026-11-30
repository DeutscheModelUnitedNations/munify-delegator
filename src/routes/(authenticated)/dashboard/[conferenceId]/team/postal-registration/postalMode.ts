/**
 * The three jobs of the postal registration, each a tab of its own: checking one person (a code
 * scanned or a name searched), scanning a stack of pages with the camera, taking in files.
 */
const POSTAL_MODES = ['person', 'pages', 'files'] as const;
export type PostalMode = (typeof POSTAL_MODES)[number];

const isMode = (value: unknown): value is PostalMode => POSTAL_MODES.some((mode) => mode === value);

/**
 * The tab the page opens on: a person named in the link (a code opened by a phone's camera app)
 * opens them; otherwise the tab used last in this browser, else checking a person.
 */
export function openingMode({ stored, personInLink }: { stored: unknown; personInLink: boolean }) {
	if (personInLink) return 'person';
	return isMode(stored) ? stored : 'person';
}
