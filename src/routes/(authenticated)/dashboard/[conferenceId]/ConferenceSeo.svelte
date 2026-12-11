<script lang="ts">
	import { page } from '$app/state';
	import { client } from '#lib/api/rumbleClient/client';
	import Seo from '#lib/components/Seo.svelte';
	import { conferenceEventJsonLd, localeLinks, type PublicConference } from '#lib/seo/seo';
	import { conferenceDescription, isIndexableConference } from '#lib/seo/conferenceSeo';
	import { getLocale } from '#lib/paraglide/runtime';

	/**
	 * Title, description and schema.org `Event` of a conference's public page
	 * (`docs/architecture/seo.md`). A conference that is not public (or does not exist) is
	 * `noindex`; its title stays the shell's.
	 */
	let { conferenceId }: { conferenceId: string } = $props();

	const [row] = $derived(
		await client.liveQuery.conferences({
			__args: { where: { id: { eq: conferenceId } } },
			title: true,
			longTitle: true,
			location: true,
			website: true,
			startConference: true,
			endConference: true,
			applicationDeadline: true,
			state: true,
			feeAmount: true,
			currency: true
		})
	);
	const conference: PublicConference | undefined = $derived(
		row
			? {
					title: row.title,
					longTitle: row.longTitle,
					location: row.location,
					website: row.website,
					startConference: new Date(row.startConference),
					endConference: new Date(row.endConference),
					applicationDeadline: new Date(row.applicationDeadline),
					state: row.state,
					feeAmount: row.feeAmount,
					currency: row.currency
				}
			: undefined
	);
	const description = $derived(conference ? conferenceDescription(conference) : undefined);
	const canonical = $derived(localeLinks({ url: page.url, locale: getLocale() }).canonical);
</script>

{#if conference && description && isIndexableConference(conference)}
	<Seo
		title={conference.longTitle || conference.title}
		{description}
		jsonLd={conferenceEventJsonLd({ conference, url: canonical, description })}
	/>
{/if}

<svelte:head>
	{#if !conference || !isIndexableConference(conference)}
		<meta name="robots" content="noindex" />
	{/if}
</svelte:head>
