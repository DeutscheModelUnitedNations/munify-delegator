import { z } from 'zod';
import { m } from '#lib/paraglide/messages';

/** A host typed without its scheme: `mun-sh.de`, `mun-sh.de:8443/info`. */
const BARE_ADDRESS = /^[\p{L}\p{N}-]+(\.[\p{L}\p{N}-]+)+(:\d+)?([/?#].*)?$/u;

/**
 * The web address somebody typed, safe to link to: an `http(s)` one as typed, one without a scheme
 * (`mun-sh.de`) with `https://` in front. Undefined for everything else, `javascript:` and `data:`
 * links above all, which would run as the page's own code.
 */
export function webAddressOf(typed: string | null | undefined) {
	const trimmed = typed?.trim() ?? '';
	const address = BARE_ADDRESS.test(trimmed) ? `https://${trimmed}` : trimmed;
	return /^https?:\/\/\S+$/i.test(address) && URL.canParse(address) ? address : undefined;
}

/** An optional web address as an argument of the API: stored as `webAddressOf` reads it, empty as none. */
export const webAddressSchema = z
	.string()
	.nullish()
	.transform((typed, ctx) => {
		if (typed === null || typed === undefined) return typed;
		if (!typed.trim()) return null;
		const address = webAddressOf(typed);
		if (address) return address;
		ctx.issues.push({ code: 'custom', input: typed, message: m.pleaseEnterAValidWebsite() });
		return z.NEVER;
	});

/** The same check for a text field of a form; the API writes the scheme in front (`webAddressSchema`). */
export const webAddressFieldSchema = z
	.string()
	.refine((typed) => !typed.trim() || webAddressOf(typed) !== undefined, {
		error: () => m.pleaseEnterAValidWebsite()
	});
