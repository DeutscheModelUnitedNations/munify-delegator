<script lang="ts">
	import { resolve } from '$app/paths';
	import { DocsArticle } from '@deutschemodelunitednations/docs-kit/components';
	import { DOCS_ICON_PREFIX } from '#lib/docs/render';
	import { nav } from '#lib/docs/nav';
	import { m } from '#lib/paraglide/messages';
	import { isLocale, localizeHref } from '#lib/paraglide/runtime';
	import Seo from '#lib/components/Seo.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const title = $derived(
		data.doc?.frontmatter.title ?? nav.findCategory(data.slug)?.label() ?? data.slug
	);
	const description = $derived(
		data.doc?.frontmatter.description ?? nav.findCategory(data.slug)?.description()
	);
	// A page missing in this locale shows the German one: that one is the page to index
	const contentLocale = $derived(
		data.doc && isLocale(data.doc.locale) ? data.doc.locale : undefined
	);
</script>

<Seo {title} {description} {contentLocale} type="article" />

<DocsArticle
	{nav}
	slug={data.slug}
	doc={data.doc}
	titles={data.titles}
	href={(slug) => localizeHref(resolve('/docs/[...slug]', { slug }))}
	labels={{ onThisPage: m.docsOnThisPage(), editPage: m.docsEditPage() }}
	fallbackNotice={data.fallback ? m.docsFallbackNotice() : undefined}
	editUrl={data.doc
		? `https://github.com/DeutscheModelUnitedNations/munify-delegator/edit/main/docs/${data.doc.locale}/${data.slug}.md`
		: undefined}
	iconPrefix={DOCS_ICON_PREFIX}
/>
