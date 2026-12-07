<script lang="ts">
	import type { AdministrativestatusEnum } from '#lib/api/rumbleClient/client';
	import type { StatusChange } from '../tabs/participantStatus';
	import { administrativeOptions, FORMALITY_META } from './formalityOptions';
	import StatusRow from './StatusRow.svelte';

	/** The person's payment status, changed where it is shown (the payment section's header). */
	interface Props {
		status: { paymentStatus: AdministrativestatusEnum } | undefined;
		change: (input: StatusChange) => Promise<void>;
	}

	let { status, change }: Props = $props();
</script>

<StatusRow
	title={FORMALITY_META.paymentStatus.title()}
	active={status?.paymentStatus ?? 'PENDING'}
	options={administrativeOptions()}
	change={(value) => change({ paymentStatus: value })}
/>
