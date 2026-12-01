<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { toast } from 'svelte-sonner';
	import {
		MCP_CLIENT_GROUPS,
		mcpClientGroupLabel,
		mcpClientGuides,
		type McpClientId
	} from './mcpClientGuides';

	/** Step-by-step guides to connect the MCP server in the common AI apps, one shown at a time. */
	let { serverUrl }: { serverUrl: string } = $props();

	const guides = $derived(mcpClientGuides(serverUrl));
	let selected = $state<McpClientId>('claude');
	const guide = $derived(guides.find((entry) => entry.id === selected) ?? guides[0]);

	const copy = async (text: string) => {
		try {
			await navigator.clipboard.writeText(text);
			toast.success(m.aiGuideCopied());
		} catch {
			// no clipboard (insecure context, denied): the snippet stays selectable
			toast.error(m.aiGuideCopyFailed());
		}
	};
</script>

<div class="flex flex-col gap-4" data-testid="ai-access-guides">
	<div class="flex flex-col gap-1">
		<h3 class="font-semibold">{m.aiGuideTitle()}</h3>
		<p class="text-sm opacity-70">{m.aiGuideIntro()}</p>
	</div>

	<div class="flex flex-col gap-3" role="group" aria-label={m.aiGuidePickLabel()}>
		{#each MCP_CLIENT_GROUPS as group (group)}
			<div class="flex flex-col gap-1">
				<span class="text-xs font-semibold tracking-wide uppercase opacity-60">
					{mcpClientGroupLabel(group)}
				</span>
				<div class="flex flex-wrap gap-2">
					{#each guides.filter((entry) => entry.group === group) as entry (entry.id)}
						<button
							type="button"
							class="btn btn-sm {entry.id === selected ? 'btn-primary' : 'btn-outline'}"
							aria-pressed={entry.id === selected}
							onclick={() => (selected = entry.id)}
						>
							<i
								aria-hidden="true"
								class="{entry.id === selected ? 'ph-fill' : 'ph-duotone'} ph-{entry.icon}"
							></i>
							{entry.name}
						</button>
					{/each}
				</div>
			</div>
		{/each}
	</div>

	<div class="bg-base-100 rounded-box flex flex-col gap-3 p-4" data-testid="ai-access-guide">
		<h4 class="flex items-center gap-2 font-semibold">
			<i aria-hidden="true" class="ph-duotone ph-{guide.icon}"></i>
			{guide.name}
		</h4>
		<ol class="flex flex-col gap-3">
			{#each guide.steps as step, index (index)}
				<li class="flex gap-3">
					<span
						class="bg-primary text-primary-content flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold"
						aria-hidden="true"
					>
						{index + 1}
					</span>
					<div class="flex min-w-0 grow flex-col gap-2">
						<p class="text-sm">{step.text}</p>
						{#if step.snippet}
							<div class="relative">
								<pre class="bg-base-200 rounded-box overflow-x-auto p-3 pr-12 text-xs"><code
										>{step.snippet}</code
									></pre>
								<button
									type="button"
									class="btn btn-ghost btn-xs btn-square absolute top-2 right-2"
									onclick={() => step.snippet && copy(step.snippet)}
									aria-label={m.aiGuideCopy()}
									title={m.aiGuideCopy()}
								>
									<i aria-hidden="true" class="ph-duotone ph-copy"></i>
								</button>
							</div>
						{/if}
					</div>
				</li>
			{/each}
		</ol>
		{#if guide.note}
			<p class="text-sm opacity-70">
				<i aria-hidden="true" class="ph-duotone ph-info"></i>
				{guide.note}
			</p>
		{/if}
		{#if guide.docsUrl}
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the vendor's own site -->
			<a href={guide.docsUrl} target="_blank" rel="noopener noreferrer" class="link text-sm">
				{m.aiGuideDocs()}
				<i aria-hidden="true" class="ph-duotone ph-arrow-square-out"></i>
			</a>
		{/if}
	</div>

	<p class="text-sm">
		<i aria-hidden="true" class="ph-duotone ph-chat-circle-text"></i>
		{m.aiGuideFirstQuestion()}
	</p>
</div>
