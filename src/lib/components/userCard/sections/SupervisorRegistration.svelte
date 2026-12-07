<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { client } from '#lib/api/rumbleClient/client';
	import Row from '../ui/Row.svelte';
	import CodeValue from '../ui/CodeValue.svelte';

	/** The code a supervisor's students connect with, as a row of a `Section`. */
	interface Props {
		supervisorId: string;
	}

	let { supervisorId }: Props = $props();

	const supervisor = $derived(
		await client.liveQuery.conferenceSupervisor({
			__args: { id: supervisorId },
			id: true,
			connectionCode: true
		})
	);
</script>

<Row icon="link" title={m.connectionCode()}>
	<CodeValue
		code={supervisor.connectionCode}
		name={m.connectionCode()}
		rotate={() =>
			client.mutate.rotateSupervisorConnectionCode({
				__args: { id: supervisorId },
				id: true,
				connectionCode: true
			})}
	/>
</Row>
