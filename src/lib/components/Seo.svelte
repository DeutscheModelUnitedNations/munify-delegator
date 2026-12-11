<script lang="ts">
	import { page } from '$app/state';
	import { dev } from '$app/env';
	import { getLocale, type Locale } from '#lib/paraglide/runtime';
	import { jsonLdScript, localeLinks, pageTitle, SITE_NAME } from '#lib/seo/seo';

	/**
	 * The head of a page search engines index (`docs/architecture/seo.md`): title, description,
	 * canonical and per-locale URLs, Open Graph and Twitter texts, structured data. The share image
	 * comes from `BrandHead` in the root layout. Pages behind a login need none of this: they are
	 * answered `noindex` (`robotsHandle`) and set only their `<title>`.
	 */
	let {
		title,
		description,
		contentLocale,
		noindex = false,
		type = 'website',
		jsonLd
	}: {
		/** The page's own title, before ` – MUNify DELEGATOR`; the name alone when left out */
		title?: string;
		description?: string;
		/** The locale of the text shown, when it is not the page's (the manual's fallback) */
		contentLocale?: Locale;
		noindex?: boolean;
		type?: 'website' | 'article';
		/** Schema.org data, one object or several */
		jsonLd?: object | object[];
	} = $props();

	const links = $derived(localeLinks({ url: page.url, locale: getLocale(), contentLocale }));
	const fullTitle = $derived(pageTitle({ title, dev }));
	const structured = $derived(
		jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]).map(jsonLdScript).join('') : ''
	);
</script>

<svelte:head>
	<title>{fullTitle}</title>
	{#if description}
		<meta name="description" content={description} />
	{/if}
	{#if noindex}
		<meta name="robots" content="noindex" />
	{:else}
		<link rel="canonical" href={links.canonical} />
		{#each links.alternates as alternate (alternate.hreflang)}
			<link rel="alternate" hreflang={alternate.hreflang} href={alternate.href} />
		{/each}
		{#if links.alternates.length > 0}
			<link rel="alternate" hreflang="x-default" href={links.xDefault} />
		{/if}
	{/if}
	<meta property="og:site_name" content={SITE_NAME} />
	<meta property="og:type" content={type} />
	<meta property="og:title" content={title ?? SITE_NAME} />
	<meta property="og:url" content={links.canonical} />
	<meta property="og:locale" content={links.ogLocale} />
	{#each links.ogLocaleAlternates as alternate (alternate)}
		<meta property="og:locale:alternate" content={alternate} />
	{/each}
	{#if description}
		<meta property="og:description" content={description} />
		<meta name="twitter:description" content={description} />
	{/if}
	<meta name="twitter:title" content={title ?? SITE_NAME} />
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- JSON with every `<` escaped (`jsonLdScript`) -->
	{@html structured}
</svelte:head>
