<!--
	@component
	One function of a team member as a switch that saves on its own: in a committee (chair,
	consultant), for a custom role (its support) or, without either, for the whole conference
	(trusted person). Used in the functions dialog and in the team table's function columns.
-->
<script lang="ts">
	import { client } from '#lib/api/rumbleClient/client';

	interface Props {
		teamMemberId: string;
		kind: 'CHAIR' | 'CONSULTANT' | 'TRUSTED_PERSON' | 'ROLE_SUPPORT';
		committeeId?: string;
		/** The custom role of a `ROLE_SUPPORT` */
		roleId?: string;
		/** The function's id while the member holds it */
		heldId?: string;
		label: string;
		/** Smaller, for the switches in the team table */
		compact?: boolean;
	}

	let { teamMemberId, kind, committeeId, roleId, heldId, label, compact = false }: Props = $props();

	async function save(input: HTMLInputElement) {
		try {
			if (heldId) {
				await client.mutate.removeTeamFunction({ __args: { id: heldId } });
			} else {
				await client.mutate.giveTeamFunction({
					__args: { teamMemberId, committeeId, roleId, kind },
					id: true
				});
			}
		} catch {
			// the failure is toasted globally
			input.checked = !!heldId;
		}
	}
</script>

<input
	type="checkbox"
	class="toggle toggle-primary {compact ? 'toggle-xs' : 'toggle-sm'}"
	checked={!!heldId}
	aria-label={label}
	onchange={(event) => save(event.currentTarget)}
/>
