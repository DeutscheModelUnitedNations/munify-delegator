import { m } from '#lib/paraglide/messages';
import { daysBetween, type PostalShipment } from '#lib/helpers/postalShipment';

interface ShipmentDates {
	sentAt: Date | string | null | undefined;
	arrivedAt: Date | string | null | undefined;
	now: Date;
	onDay: (date: Date | string) => string;
}

const LOOKS: Record<
	PostalShipment,
	{ color: string; icon: string; label: (dates: ShipmentDates) => string }
> = {
	ARRIVED: {
		color: 'badge-success',
		icon: 'mailbox',
		label: ({ arrivedAt, onDay }) =>
			arrivedAt ? m.postalShipmentArrivedOn({ date: onDay(arrivedAt) }) : m.postalShipmentArrived()
	},
	IN_TRANSIT: {
		color: 'badge-info',
		icon: 'truck',
		label: ({ sentAt, onDay }) =>
			sentAt ? m.postalShipmentInTransitSince({ date: onDay(sentAt) }) : m.postalShipmentInTransit()
	},
	POSSIBLY_LOST: {
		color: 'badge-warning',
		icon: 'warning',
		label: ({ sentAt, now }) =>
			m.postalShipmentPossiblyLostFor({ days: sentAt ? daysBetween({ from: sentAt, to: now }) : 0 })
	},
	NOT_SENT: {
		color: 'badge-neutral',
		icon: 'envelope-simple',
		label: () => m.postalShipmentNotSent()
	}
};

/** How a shipment shows as a badge: its colour, icon and label with the date that says it. */
export function shipmentLook({ shipment, ...dates }: ShipmentDates & { shipment: PostalShipment }) {
	const look = LOOKS[shipment];
	return { color: look.color, icon: look.icon, label: look.label(dates) };
}
