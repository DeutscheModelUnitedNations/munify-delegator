<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { client } from '#lib/api/rumbleClient/client';
	import { delegationSchoolsLabel } from '#lib/helpers/delegationSchools';
	import Row from '../ui/Row.svelte';
	import CodeValue from '../ui/CodeValue.svelte';

	/**
	 * The code a delegation's members join with and their schools (it keeps none of its own), as rows
	 * of a `Section`.
	 */
	interface Props {
		delegationId: string;
	}

	let { delegationId }: Props = $props();

	const delegation = $derived(
		await client.liveQuery.delegation({
			__args: { id: delegationId },
			id: true,
			entryCode: true,
			members: { school: { name: true } }
		})
	);
</script>

<Row icon="graduation-cap" title={m.schoolsOfMembers()}>
	{delegationSchoolsLabel(delegation.members) ?? m.noSchoolGiven()}
</Row>
<Row icon="link" title={m.entryCode()}>
	<CodeValue
		code={delegation.entryCode}
		name={m.entryCode()}
		rotate={() =>
			client.mutate.updateDelegation({
				__args: { id: delegationId, resetEntryCode: true },
				id: true,
				entryCode: true
			})}
	/>
</Row>
