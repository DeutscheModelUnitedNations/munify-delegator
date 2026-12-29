import { implementObject, implementQuery, implementCount } from '#api/rumble';
import { registerBankTransferAbilities } from './bankTransferPermissions';

registerBankTransferAbilities();

implementObject({ table: 'bankTransfer' });
implementQuery({ table: 'bankTransfer' });
// `bankTransfersCount(where)`: how many payments the sync settled, which the payments page shows
implementCount({ table: 'bankTransfer' });
