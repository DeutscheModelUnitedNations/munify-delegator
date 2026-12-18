import { z } from 'zod';
import type { LetterKind } from './letterKinds';

/**
 * Where a letter goes (`docs/architecture/invitation-letters.md`): the school's address, the
 * person's own, the head of their school (exemption requests), or lines the team typed.
 */
export const ADDRESS_SOURCES = ['SCHOOL', 'PERSONAL', 'SCHOOL_HEAD', 'CUSTOM'] as const;
export type AddressSource = (typeof ADDRESS_SOURCES)[number];

/** A typed address: a window envelope shows about eight lines. Optional, so a missing one passes. */
export const customAddressSchema = z.array(z.string().max(120)).max(8).nullish();

/**
 * The address a letter of `kind` goes to when `source` was picked: typed lines always count; an
 * exemption request otherwise goes to the school's head, every other letter never does (`fallback`
 * then, when the head was picked for an exemption request before switching).
 */
export function effectiveAddressSource({
	kind,
	source,
	fallback
}: {
	kind: LetterKind;
	source: AddressSource;
	fallback: Exclude<AddressSource, 'SCHOOL_HEAD' | 'CUSTOM'>;
}): AddressSource {
	if (source === 'CUSTOM') return 'CUSTOM';
	if (kind === 'EXEMPTION_REQUEST') return 'SCHOOL_HEAD';
	return source === 'SCHOOL_HEAD' ? fallback : source;
}

/** Typed lines as the letter prints them: trimmed, empty ones left out. */
export const customAddressLines = (lines: readonly string[]) =>
	lines.map((line) => line.trim()).filter(Boolean);

/**
 * What the dialog says is wrong with a shown address: parts of it missing, no school for an
 * exemption request, no address at all; undefined for a whole one.
 */
export function addressProblem({
	address,
	source
}: {
	address: { lines: readonly string[]; missing: boolean } | null | undefined;
	source: AddressSource;
}): 'incomplete' | 'noSchool' | 'none' | undefined {
	if (!address?.missing) return undefined;
	if (address.lines.length > 1) return 'incomplete';
	return source === 'SCHOOL_HEAD' ? 'noSchool' : 'none';
}
