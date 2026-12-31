import {
	formalitiesOf,
	isOpen,
	needsGuardian,
	type FormalityStatuses
} from '#lib/components/userCard/formalities';
import { owesOwnFormalities } from '#lib/helpers/owesOwnFormalities';

/**
 * Which nametags a file holds: everybody's, or only those of people whose registration is settled
 * (`complete`) or still lacks something (`incomplete`). The incomplete ones must not lie ready on a
 * check-in table: these people have to see participant care first.
 */
export type BadgeSelection = 'all' | 'complete' | 'incomplete';

/**
 * Whether nothing is open for the person: the fee and the signed papers, by the same rule as the
 * formalities on their card. A supervisor who does not attend owes nothing.
 */
export function registrationComplete({
	status,
	birthday,
	startConference,
	supervisor
}: {
	/** Their status row; without one everything is open. */
	status: FormalityStatuses | undefined;
	birthday: Date | null | undefined;
	startConference: Date | null | undefined;
	/** Set for supervisors, who need no guardian. */
	supervisor?: { plansOwnAttendenceAtConference: boolean };
}): boolean {
	if (!owesOwnFormalities(supervisor)) return true;
	return !formalitiesOf({
		status,
		needsGuardian: needsGuardian({
			isConferenceSupervisor: !!supervisor,
			birthday,
			startConference
		})
	}).some(isOpen);
}

export function selectBadges<T extends { complete: boolean }>({
	rows,
	selection
}: {
	rows: readonly T[];
	selection: BadgeSelection;
}): T[] {
	if (selection === 'all') return [...rows];
	return rows.filter((row) => row.complete === (selection === 'complete'));
}
