<script lang="ts">
	/** How far something on its way is, as bars that fill one after the other (payment, post). */
	interface Props {
		label: string;
		stages: { label: string; at: string; done: boolean }[];
	}

	let { label, stages }: Props = $props();
</script>

<ol
	class="grid gap-2"
	style:grid-template-columns="repeat({stages.length}, minmax(0, 1fr))"
	aria-label={label}
>
	{#each stages as stage (stage.label)}
		<li class="flex flex-col gap-2" aria-current={stage.done ? undefined : 'step'}>
			<span class="h-2 rounded-full {stage.done ? 'bg-success' : 'bg-base-300'}"></span>
			<span class="font-bold">{stage.label}</span>
			<span class="text-base-content/70 text-sm">{stage.at}</span>
		</li>
	{/each}
</ol>
