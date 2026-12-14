<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import EmailLayout from './EmailLayout.svelte';
	import EmailButton from './EmailButton.svelte';
	import EmailParagraphs from './EmailParagraphs.svelte';
	import EmailText from './EmailText.svelte';
	import EmailBlocks from './EmailBlocks.svelte';
	import EmailItemList from './EmailItemList.svelte';
	import { smallStyle } from './brand';
	import type { MailBlock } from '../announcementBlocks';
	import type { MailItem } from './inlineLinks';

	/** One automatic mail to a participant or supervisor (`#api/handlers/email/emailContent`). */
	interface Props {
		heading: string;
		recipientName: string;
		paragraphs: string[];
		/** The list; an item with a `url` links as a whole, its `items` are a nested list. */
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
</script>

<EmailLayout {heading} {conferenceTitle} preview={paragraphs[0]} {conferenceFooter}>
	<EmailParagraphs greeting={m.emailGreeting({ name: recipientName })} {paragraphs} />

	{#if items.length > 0}
		<EmailItemList {items} />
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
