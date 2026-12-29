import { implementObject } from '#api/rumble';
import { registerUserReferenceInPaymentTransactionAbilities } from './userReferenceInPaymentTransactionPermissions';

registerUserReferenceInPaymentTransactionAbilities();

implementObject({
	table: 'userReferenceInPaymentTransaction'
});
