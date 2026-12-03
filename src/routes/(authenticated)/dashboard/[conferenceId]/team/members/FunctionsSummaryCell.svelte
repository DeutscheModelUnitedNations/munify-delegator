<!--
	@component
	Every function a team member holds, as short badges, in the order the conference lists them.
-->
<script lang="ts">
	interface Props {
		badges: readonly { key: string; label: string; variant: string }[];
	}

	let { badges }: Props = $props();
</script>

<div class="flex flex-wrap gap-1">
	{#each badges as badge (badge.key)}
		<span class="badge badge-sm whitespace-nowrap {badge.variant}">{badge.label}</span>
	{/each}
</div>
