import { abilities } from '#api/rumble';
import { systemAdmin } from '#api/services/authHelper/rules';

export function registerNationAbilities() {
	// Everybody, signed in or not, reads the nations: global reference data, edited only by system
	// admins.
	abilities.nation.allow('read');
	abilities.nation.allow(['update', 'delete']).when(systemAdmin);
}
