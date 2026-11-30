// Noto merged into static TrueType files (Go Noto Universal, `typst-assets/README.md`), shared with
// the Typst PDFs: Kurrent has every script in use today and the core of CJK, CJK Extra the
// ideographs Kurrent leaves out. Each is fetched only when a text needs it.
import kurrentRegularUrl from '../../../typst-assets/fonts/GoNotoKurrent-Regular.ttf?url';
import kurrentBoldUrl from '../../../typst-assets/fonts/GoNotoKurrent-Bold.ttf?url';
import cjkExtraUrl from '../../../typst-assets/fonts/GoNotoCJKExtra.ttf?url';

export type FallbackFont = 'kurrentRegular' | 'kurrentBold' | 'cjkExtra';

const URLS: Record<FallbackFont, string> = {
	kurrentRegular: kurrentRegularUrl,
	kurrentBold: kurrentBoldUrl,
	cjkExtra: cjkExtraUrl
};

const fetched = new Map<FallbackFont, Promise<ArrayBuffer>>();

/** The font's bytes, fetched once per page load (the files are large, the browser caches them). */
export function fetchFallbackFont(font: FallbackFont): Promise<ArrayBuffer> {
	const known = fetched.get(font);
	if (known) return known;
	const loading = fetch(URLS[font]).then((response) => {
		if (!response.ok) throw new Error(`Could not load the font ${font} (${response.status})`);
		return response.arrayBuffer();
	});
	fetched.set(font, loading);
	// a failed fetch is tried again next time
	loading.catch(() => fetched.delete(font));
	return loading;
}
