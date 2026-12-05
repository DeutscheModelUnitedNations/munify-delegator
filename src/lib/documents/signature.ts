import { z } from 'zod';
import type { ParticipationKind } from './conditions';

/**
 * The drawn part of a signature (`docs/plans/digital-documents.md`, "Signing"). The pad sends its
 * strokes as points, never markup: the server builds the SVG from numbers only, so nothing a
 * browser sends ends up in a file as it came.
 */

/** The pad's drawing area; points are in these units. */
export const SIGNATURE_WIDTH = 600;
export const SIGNATURE_HEIGHT = 200;

const MAX_POINTS = 8000;

const point = z.tuple([
	z.number().min(0).max(SIGNATURE_WIDTH),
	z.number().min(0).max(SIGNATURE_HEIGHT)
]);

export const signatureStrokesSchema = z
	.array(z.array(point).min(1).max(2000))
	.min(1)
	.max(80)
	.refine((strokes) => strokes.reduce((sum, stroke) => sum + stroke.length, 0) <= MAX_POINTS, {
		error: 'too many points'
	});

export type SignatureStrokes = z.infer<typeof signatureStrokesSchema>;
export type SignaturePoint = SignatureStrokes[number][number];

const round = (value: number) => Math.round(value * 10) / 10;

/** A stroke as path data; a single point becomes a dot. */
export function strokePath(stroke: readonly SignaturePoint[]) {
	const [first, ...rest] = stroke;
	const start = `M${round(first[0])} ${round(first[1])}`;
	if (rest.length === 0) return `${start} l0.1 0`;
	return `${start} ${rest.map(([x, y]) => `L${round(x)} ${round(y)}`).join(' ')}`;
}

/** The signature as an SVG file: dark round strokes on nothing. */
export function signatureSvg(strokes: SignatureStrokes) {
	const paths = strokes
		.map(
			(stroke) =>
				`<path d="${strokePath(stroke)}" fill="none" stroke="#1B1837" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`
		)
		.join('');
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIGNATURE_WIDTH} ${SIGNATURE_HEIGHT}" width="${SIGNATURE_WIDTH}" height="${SIGNATURE_HEIGHT}">${paths}</svg>`;
}

/** A name as compared when signing: case, accents' composition and spacing do not count. */
function comparableName(name: string) {
	return name.normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('de');
}

/**
 * Whether the typed name is the person's name: their given and family name in either order, as
 * stored (a middle name typed or left out does not matter as long as both stored parts are there).
 */
export function signerNameMatches({
	typed,
	givenName,
	familyName
}: {
	typed: string;
	givenName: string | null | undefined;
	familyName: string | null | undefined;
}) {
	const words = comparableName(typed).split(' ');
	const given = comparableName(givenName ?? '');
	const family = comparableName(familyName ?? '');
	if (!given || !family) return false;
	const text = words.join(' ');
	const contains = (part: string) => ` ${text} `.includes(` ${part} `);
	return (
		contains(given) &&
		contains(family) &&
		words.length <= given.split(' ').length + family.split(' ').length + 2
	);
}

/**
 * What a person takes part as, for a document's audience: delegates and single participants
 * always, supervisors only while they attend in person (`owesOwnFormalities`).
 */
export function participationKindOf(row: {
	delegationMember: unknown;
	singleParticipant: unknown;
	conferenceSupervisor: { plansOwnAttendenceAtConference: boolean } | null | undefined;
}): ParticipationKind | undefined {
	if (row.delegationMember) return 'DELEGATE';
	if (row.singleParticipant) return 'SINGLE';
	if (row.conferenceSupervisor?.plansOwnAttendenceAtConference) return 'SUPERVISOR';
	return undefined;
}
