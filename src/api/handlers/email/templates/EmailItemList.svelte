<script lang="ts">
	import { Link } from '@better-svelte-email/components';
	import { brand, textStyle } from './brand';
	import type { MailItem } from './inlineLinks';

	/** A mail's list: plain or linked lines, a linked line's `items` as a nested list below it. */
	let { items }: { items: readonly MailItem[] } = $props();

	const linkStyle = `color: ${brand.primary}; text-decoration: underline;`;
</script>

<ul style="{textStyle} padding-left: 20px;">
	{#each items as item, index (index)}
		<li style="margin-bottom: 6px;">
			{#if typeof item === 'string'}
				{item}
			{:else}
				<Link href={item.url} style={linkStyle}>{item.text}</Link>
				{#if item.items?.length}
					<ul style="padding-left: 20px; margin: 6px 0 0; list-style-type: circle;">
						{#each item.items as link, linkIndex (linkIndex)}
							<li style="margin-bottom: 4px;">
								<Link href={link.url} style={linkStyle}>{link.text}</Link>
							</li>
						{/each}
					</ul>
				{/if}
			{/if}
		</li>
	{/each}
</ul>
