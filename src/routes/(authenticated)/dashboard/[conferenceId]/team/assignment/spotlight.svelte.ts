/**
 * How a card on the board stands out while the pointer rests on a role it wishes for, and how
 * that wish stands out in its list. Strong enough to find on a full screen at a glance; still,
 * so a sweep across the roles does not flicker.
 */
export const SPOTLIT_CARD = 'bg-primary/15 ring-primary ring-2 ring-inset';
export const SPOTLIT_WISH = 'bg-primary text-primary-content rounded-field px-1 font-semibold';

/**
 * The role under the pointer (or holding keyboard focus) on a board. A role leaving clears it
 * only while it is still the lit one, so entering the next role before the last one reports
 * leaving keeps the new one lit.
 */
export function createRoleSpotlight() {
	let roleId = $state<string>();
	return {
		get roleId() {
			return roleId;
		},
		set({ roleId: changed, on }: { roleId: string; on: boolean }) {
			if (on) roleId = changed;
			else if (roleId === changed) roleId = undefined;
		}
	};
}
