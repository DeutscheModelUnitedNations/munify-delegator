import { activeSeatCount } from './rolePopularityTable';

/**
 * The role popularity's seat filter: the size the team chose, while some role still has it. A size
 * that vanishes on a refetch is forgotten, not just hidden, so a later refetch bringing it back
 * does not narrow the table again while the selector shows "All". Create it during component
 * initialisation (it runs an effect).
 */
export function createSeatChoice(seatCounts: () => readonly number[]) {
	let chosen = $state<number | undefined>(undefined);
	const shown = $derived(activeSeatCount({ seats: chosen, seatCounts: seatCounts() }));

	$effect(() => {
		if (shown !== chosen) chosen = shown;
	});

	return {
		/** The size the table narrows to; undefined shows every size. */
		get seats() {
			return shown;
		},
		choose(seats: number | undefined) {
			chosen = seats;
		}
	};
}
