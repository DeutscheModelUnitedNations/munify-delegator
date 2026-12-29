<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import BadgeGeneratorLinks from '#lib/components/BadgeGeneratorLinks.svelte';
	import type { Badge } from '#lib/helpers/badgeCsv';

	/** The file of the people a section's other files leave out, and what counts as incomplete. */
	interface Props {
		badges: () => Promise<Badge[]>;
		/** Without the extension */
		filename: string;
	}

	let { badges, filename }: Props = $props();
</script>

<div class="col-span-full flex flex-col gap-3">
	<div role="status" class="alert alert-warning alert-soft">
		<i aria-hidden="true" class="ph-duotone ph-warning"></i>
		<span>{m.badgeIncompleteHint()}</span>
	</div>
	<BadgeGeneratorLinks
		variant="tile"
		{badges}
		{filename}
		label={m.badgeIncomplete()}
		emptyMessage={m.badgeIncompleteNone()}
	/>
</div>
