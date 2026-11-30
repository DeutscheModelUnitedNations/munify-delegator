import { manualSources } from '#lib/docs/content.server';
import { nav } from '#lib/docs/nav';
import { baseLocale, localizeHref, locales, type Locale } from '#lib/paraglide/runtime';
import { buildManualIndex, manualPages, type ManualIndex } from './manual';

/**
 * The manual bundled into this build, split and indexed once per locale and origin. Module state
 * is fine here: the manual is the same for everyone and holds nothing about anyone.
 */

export const MANUAL_LOCALES = locales;

const indexes = new Map<string, ManualIndex>();

/** The manual in `locale`, its links pointing at `origin`. */
export function manualIndexOf({ locale, origin }: { locale: Locale; origin: string }) {
	const key = `${locale} ${origin}`;
	const cached = indexes.get(key);
	if (cached) return cached;
	const pages = manualPages({
		sources: manualSources,
		slugs: nav.pageSlugs,
		locale,
		baseLocale,
		location: { origin, docsPath: localizeHref('/docs', { locale }) }
	});
	const index = buildManualIndex(pages);
	indexes.set(key, index);
	return index;
}
