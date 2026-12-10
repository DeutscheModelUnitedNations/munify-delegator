/**
 * The name of the language a stored locale tag stands for, written in `inLocale`.
 *
 * Accounts keep the locale their identity provider sent, which may carry Unicode extensions
 * (`de-u-rg-dezzzz`, a region override) or be no valid tag at all. `Intl.DisplayNames#of` throws
 * a `RangeError` for both, so the tag is reduced to its base name first, and anything that still
 * cannot be named is shown as stored.
 */
export function localeLanguageName({ locale, inLocale }: { locale: string; inLocale: string }) {
	try {
		const { baseName } = new Intl.Locale(locale);
		return new Intl.DisplayNames([inLocale], { type: 'language' }).of(baseName) ?? locale;
	} catch {
		return locale;
	}
}
