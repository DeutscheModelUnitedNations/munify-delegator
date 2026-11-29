<script lang="ts">
	import { getLocale } from '#lib/paraglide/runtime';
	import type { PostalShipment } from '#lib/helpers/postalShipment';
	import { shipmentLook } from './shipmentLook';

	/** Where someone's postal documents are (`postalShipmentOf`), as a badge with the date that says it. */
	interface Props {
		shipment: PostalShipment;
		sentAt: Date | string | null | undefined;
		arrivedAt: Date | string | null | undefined;
	}

	let { shipment, sentAt, arrivedAt }: Props = $props();

	const look = $derived(
		shipmentLook({
			shipment,
			sentAt,
			arrivedAt,
			now: new Date(),
			onDay: (date) => new Date(date).toLocaleDateString(getLocale())
		})
	);
</script>

<span class="badge badge-soft {look.color} gap-1 whitespace-nowrap">
	<i aria-hidden="true" class="ph-duotone ph-{look.icon}"></i>
	{look.label}
</span>
