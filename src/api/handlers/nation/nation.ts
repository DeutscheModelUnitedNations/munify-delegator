import { implementObject, implementQuery } from '#api/rumble';
import { registerNationAbilities } from './nationPermissions';

registerNationAbilities();

export const NationRef = implementObject({ table: 'nation' });
implementQuery({ table: 'nation' });
