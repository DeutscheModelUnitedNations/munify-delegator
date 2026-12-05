<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { getCurrentUser } from '#lib/state/currentUser.svelte.js';
	import DocumentTemplates from './DocumentTemplates.svelte';

	/** The global application documents every new conference copies, kept by the system admins. */
	const currentUser = await getCurrentUser();
</script>

<div class="flex w-full flex-col gap-6 p-4 max-sm:px-0 md:p-10">
	<header class="flex flex-col gap-2">
		<h1 class="text-3xl font-bold">{m.documentTemplatesTitle()}</h1>
		<p class="text-base-content/70 max-w-3xl">{m.documentTemplatesIntro()}</p>
	</header>
	{#if currentUser.isAdmin}
		<DocumentTemplates />
	{:else}
		<div class="alert alert-warning">{m.documentTemplatesAdminsOnly()}</div>
	{/if}
</div>
