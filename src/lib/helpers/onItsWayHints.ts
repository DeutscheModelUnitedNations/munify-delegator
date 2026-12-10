/**
 * Whether the team's hints about what is on its way (postal documents, bank transfers) show, and how
 * urgent they look.
 *
 * The figures come from `getConferenceStatistics`, which is not keyed in the cache: a result read
 * while it is being replaced reached the template without its `postalShipments` once (#778), so the
 * hints take the block as possibly missing and show nothing then.
 */

interface ShipmentFigures {
	inTransit: number;
	possiblyLost: number;
	lostAfterDays: number;
}

export interface ShipmentsHint extends ShipmentFigures {
	tone: 'info' | 'warning';
}

/** The postal shipments hint, or `undefined` while nothing is on its way (or no figures are there). */
export function shipmentsHintOf(
	shipments: ShipmentFigures | null | undefined
): ShipmentsHint | undefined {
	if (!shipments) return undefined;
	if (shipments.inTransit <= 0 && shipments.possiblyLost <= 0) return undefined;
	return {
		inTransit: shipments.inTransit,
		possiblyLost: shipments.possiblyLost,
		lostAfterDays: shipments.lostAfterDays,
		tone: shipments.possiblyLost > 0 ? 'warning' : 'info'
	};
}

interface TransferFigures {
	inTransitCount: number;
	inTransitAmount: number;
	overdueCount: number;
	overdueAmount: number;
	overdueAfterDays: number;
}

export interface TransfersHint extends TransferFigures {
	tone: 'info' | 'warning';
}

/** The bank transfers hint, or `undefined` while nobody said they transferred (or no figures are there). */
export function transfersHintOf(
	transfers: TransferFigures | null | undefined
): TransfersHint | undefined {
	if (!transfers || transfers.inTransitCount <= 0) return undefined;
	return {
		inTransitCount: transfers.inTransitCount,
		inTransitAmount: transfers.inTransitAmount,
		overdueCount: transfers.overdueCount,
		overdueAmount: transfers.overdueAmount,
		overdueAfterDays: transfers.overdueAfterDays,
		tone: transfers.overdueCount > 0 ? 'warning' : 'info'
	};
}
