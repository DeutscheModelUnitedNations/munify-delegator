<script lang="ts">
	import ActionModal from '#lib/components/ActionModal.svelte';
	import { errorToastMessage } from '#lib/utils/toast';
	import { toast } from 'svelte-sonner';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import { untrack } from 'svelte';

	interface Member {
		id: string;
		isHeadDelegate: boolean;
		user: { id: string; givenName: string | null; familyName: string | null };
	}

	interface Props {
		open: boolean;
		delegationId: string;
		members: Member[];
	}

	let { open = $bindable(false), delegationId, members }: Props = $props();

	let selectedMemberId = $state<string | null>(null);
	let isUpdating = $state(false);

	const selectedMember = $derived(members.find((member) => member.id === selectedMemberId));

	// Every time the picker opens it starts from whoever leads the delegation right now.
	$effect(() => {
		if (!open) return;
		selectedMemberId = untrack(() => members.find((member) => member.isHeadDelegate)?.id ?? null);
	});

	function close() {
		selectedMemberId = null;
		open = false;
	}

	async function confirmHeadDelegate() {
		if (!selectedMember || selectedMember.isHeadDelegate) return;
		isUpdating = true;
		try {
			await client.mutate.updateDelegation({
				__args: { id: delegationId, newHeadDelegateUserId: selectedMember.user.id },
				id: true,
				members: { id: true, isHeadDelegate: true }
			});
			close();
		} catch (error) {
			// the picker stays open, so the choice can be sent again
			toast.error(errorToastMessage(error));
		} finally {
			isUpdating = false;
		}
	}
</script>

{#if open}
	<ActionModal
		title={m.headDelegate()}
		confirmLabel={m.confirm()}
		loading={isUpdating}
		confirmDisabled={!selectedMember || selectedMember.isHeadDelegate}
		bodyClass="mt-4 flex flex-col"
		onConfirm={confirmHeadDelegate}
		onClose={close}
	>
		<div class="max-h-60 overflow-y-auto">
			{#each members as member (member.id)}
				<label class="hover:bg-base-200 rounded-field flex cursor-pointer items-center gap-2 p-2">
					<input
						type="radio"
						name="head-delegate"
						checked={selectedMemberId === member.id}
						onclick={() => (selectedMemberId = member.id)}
						disabled={member.isHeadDelegate || isUpdating}
						class="radio"
					/>
					<span>{member.user.givenName} {member.user.familyName}</span>
					{#if member.isHeadDelegate}
						<span class="badge badge-accent">
							<i aria-hidden="true" class="ph-duotone ph-medal"></i>
							<span class="sr-only">{m.headDelegate()}</span>
						</span>
					{/if}
				</label>
			{/each}
		</div>
	</ActionModal>
{/if}
