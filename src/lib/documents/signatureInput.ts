/**
 * Which pointer draws on the signature pad (`SignaturePad.svelte`), so that a tablet with a pen
 * works as paper does: one stroke at a time, by the pointer that started it (a second finger or a
 * resting hand neither hijacks nor restarts it), and once a pen was used, touches are taken for
 * the hand resting on the screen and ignored for a while (palm rejection). A finger draws again
 * once the pen has been away for `PEN_REST_MS`.
 */

/** How long after the pen's last use touches still count as the hand resting on the screen. */
export const PEN_REST_MS = 3000;

/** The least distance between two points of a stroke, in pad units: a pen is precise, a finger less so. */
export function minPointDistance(pointerType: string) {
	return pointerType === 'pen' ? 1 : 2;
}

interface PointerFacts {
	pointerId: number;
	pointerType: string;
	/** The mouse button pressed; anything but the main one (0) draws nothing. */
	button: number;
}

export function createStrokeInput() {
	let active: number | undefined;
	let penUsedAt: number | undefined;

	const touchIsPalm = (now: number) => penUsedAt !== undefined && now - penUsedAt < PEN_REST_MS;

	return {
		/** A pointer went down on the pad: whether it starts a stroke. */
		start(event: PointerFacts, now = Date.now()) {
			if (event.pointerType === 'pen') penUsedAt = now;
			if (active !== undefined || event.button > 0) return false;
			if (event.pointerType === 'touch' && touchIsPalm(now)) return false;
			active = event.pointerId;
			return true;
		},
		/** A pointer moved: whether it is the one drawing the stroke. Notes a pen hovering, too. */
		moves(event: Pick<PointerFacts, 'pointerId' | 'pointerType'>, now = Date.now()) {
			if (event.pointerType === 'pen') penUsedAt = now;
			return active !== undefined && event.pointerId === active;
		},
		/** A pointer went up or was cancelled: whether that ends the stroke. */
		end(event: Pick<PointerFacts, 'pointerId'>) {
			if (active === undefined || event.pointerId !== active) return false;
			active = undefined;
			return true;
		}
	};
}
