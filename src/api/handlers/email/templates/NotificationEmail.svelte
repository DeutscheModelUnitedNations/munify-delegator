<script lang="ts">
	import { Link } from '@better-svelte-email/components';
	import { m } from '#lib/paraglide/messages';
	import EmailLayout from './EmailLayout.svelte';
	import EmailButton from './EmailButton.svelte';
	import EmailParagraphs from './EmailParagraphs.svelte';
	import EmailText from './EmailText.svelte';
	import EmailBlocks from './EmailBlocks.svelte';
	import { brand, smallStyle, textStyle } from './brand';
	import type { MailBlock } from '../announcementBlocks';
	import type { MailItem } from './inlineLinks';

	/** One automatic mail to a participant or supervisor (`#api/handlers/email/emailContent`). */
	interface Props {
		heading: string;
		recipientName: string;
		paragraphs: string[];
		/** The list; an item with a `url` links as a whole. */
		items?: MailItem[];
		/** Paragraphs after the list. */
		closing?: string[];
		/** An announcement's own text: headings, paragraphs and lists. */
		blocks?: MailBlock[];
		button?: { label: string; url: string };
		conferenceTitle: string;
		/** The conference's footer, paragraph by paragraph. */
		conferenceFooter?: string[];
	}

	let {
		heading,
		recipientName,
		paragraphs,
		items = [],
		closing = [],
		blocks = [],
		button,
		conferenceTitle,
		conferenceFooter
	}: Props = $props();

	const linkStyle = `color: ${brand.primary}; text-decoration: underline;`;
</script>

<EmailLayout {heading} {conferenceTitle} preview={paragraphs[0]} {conferenceFooter}>
	<EmailParagraphs greeting={m.emailGreeting({ name: recipientName })} {paragraphs} />

	{#if items.length > 0}
		<ul style="{textStyle} padding-left: 20px;">
			{#each items as item, index (index)}
				<li style="margin-bottom: 6px;">
					{#if typeof item === 'string'}{item}{:else}<Link href={item.url} style={linkStyle}
							>{item.text}</Link
						>{/if}
				</li>
			{/each}
		</ul>
	{/if}

	{#each closing as paragraph, index (index)}
		<EmailText {paragraph} />
	{/each}

	<EmailBlocks {blocks} />

	{#if button}
		<EmailButton href={button.url} label={button.label} />
	{/if}

	{#snippet footer()}
		<p style={smallStyle}>{m.emailAutoFooter({ conferenceTitle })}</p>
	{/snippet}
</EmailLayout>
