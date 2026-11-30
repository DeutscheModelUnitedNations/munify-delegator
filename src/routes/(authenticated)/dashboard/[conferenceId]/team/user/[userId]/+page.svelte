<script lang="ts">
	import { untrack } from 'svelte';
	import { resolve } from '$app/paths';
	import UserCardContent from '#lib/components/userCard/UserCardContent.svelte';
	import { m } from '#lib/paraglide/messages';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();
	const conferenceId = untrack(() => params.conferenceId);
	const userId = untrack(() => params.userId);
</script>

<svelte:head>
	<title>{m.adminUserCard()}</title>
</svelte:head>

<div class="flex h-full w-full flex-col">
	<div class="mb-3 flex items-center gap-2">
		<a href={resolve(`dashboard/${conferenceId}/team/participants`)} class="btn btn-ghost btn-sm">
			<i aria-hidden="true" class="ph-duotone ph-arrow-left"></i>
			{m.back()}
		</a>
		<h1 class="text-xl font-bold">{m.adminUserCard()}</h1>
	</div>
	<div class="bg-base-100 min-h-0 flex-1">
		<UserCardContent {userId} {conferenceId} mode="page" />
	</div>
</div>
