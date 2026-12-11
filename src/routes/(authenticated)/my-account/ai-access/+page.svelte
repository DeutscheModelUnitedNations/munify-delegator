<script lang="ts">
	import { dev } from '$app/env';
	import { pageTitle } from '#lib/seo/seo';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import { getCurrentUser } from '#lib/state/currentUser.svelte.js';
	import { translateTeamRole } from '#lib/utils/enumTranslations';
	import FormFieldset from '#lib/components/form/FormFieldset.svelte';
	import AiAccessSwitch from '#lib/components/aiAccess/AiAccessSwitch.svelte';
	import AiAuditLog from '#lib/components/aiAccess/AiAuditLog.svelte';
	import McpSetupGuides from '#lib/components/aiAccess/McpSetupGuides.svelte';

	/**
	 * The person's AI assistant: how to connect it (with a guide per common AI app), the conferences it is about (every one they are on
	 * the team of, all for a system admin) with the switch of each, and what it did.
	 */

	const user = await getCurrentUser();

	const [mine, serverUrl] = $derived(
		await Promise.all([
			client.liveQuery.myAiAssistantConferences({
				conferenceId: true,
				teamRoles: true,
				canSwitch: true
			}),
			client.query.mcpServerUrl()
		])
	);
	const ids = $derived(mine.map((conference) => conference.conferenceId));
	const conferences = $derived(
		ids.length === 0
			? []
			: await client.liveQuery.conferences({
					__args: { where: { id: { in: ids } }, orderBy: { startConference: 'desc' } },
					title: true,
					mcpEnabled: true
				})
	);
	const rows = $derived(
		conferences.flatMap((conference) => {
			const own = mine.find((entry) => entry.conferenceId === conference.id);
			return own
				? [
						{
							id: conference.id,
							title: conference.title,
							enabled: conference.mcpEnabled,
							teamRoles: own.teamRoles,
							canSwitch: own.canSwitch
						}
					]
				: [];
		})
	);

	let logOpen = $state(false);
</script>

<svelte:head>
	<title>{pageTitle({ title: m.aiAccess(), dev })}</title>
</svelte:head>

<div class="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4 max-sm:px-0 md:p-10">
	<header class="flex flex-col gap-2">
		<h1 class="text-3xl font-bold">{m.aiAccess()}</h1>
		<p class="text-base-content/70">{m.aiAccessPersonalIntro()}</p>
	</header>

	<div class="alert alert-info">
		<i aria-hidden="true" class="ph-duotone ph-shield-check"></i>
		<span>{m.aiAccessPrivacy()}</span>
	</div>

	<FormFieldset title={m.aiAccessConnectTitle()}>
		{#if serverUrl}
			<p class="text-sm">{m.aiAccessConnectHelp()}</p>
			<code
				class="bg-base-100 rounded-box block w-full overflow-x-auto p-3 text-sm"
				data-testid="ai-access-server-url"
			>
				{serverUrl}
			</code>
			<div class="divider my-1"></div>
			<!-- a scalar result is typed as a subscribable; its value is the address -->
			<McpSetupGuides serverUrl={String(serverUrl)} />
		{:else}
			<p class="text-sm opacity-70">{m.aiAccessNotConfigured()}</p>
		{/if}
	</FormFieldset>

	<section class="flex flex-col gap-2">
		<h2 class="text-xl font-bold">{m.aiAccessConferencesTitle()}</h2>
		<p class="text-sm opacity-70">{m.aiAccessConferencesDescription()}</p>
		<ul
			class="bg-base-200 rounded-box divide-base-300 flex flex-col divide-y"
			data-testid="ai-access-conferences"
		>
			{#each rows as row (row.id)}
				<li class="flex items-center gap-3 px-4 py-3" data-testid="ai-access-conference">
					<div class="flex min-w-0 grow flex-col gap-1">
						<span class="font-semibold">{row.title}</span>
						<div class="flex flex-wrap gap-1">
							{#each row.teamRoles as role (role)}
								<span class="badge badge-sm badge-ghost">{translateTeamRole(role)}</span>
							{:else}
								<span class="badge badge-sm badge-ghost">{m.aiAccessAdminWithoutRole()}</span>
							{/each}
						</div>
					</div>
					<span class="badge badge-sm shrink-0 {row.enabled ? 'badge-success' : 'badge-ghost'}">
						{row.enabled ? m.aiAccessReachable() : m.aiAccessSwitchedOff()}
					</span>
					<div class="shrink-0" title={row.canSwitch ? undefined : m.aiAccessSwitchReadOnly()}>
						<AiAccessSwitch
							conferenceId={row.id}
							enabled={row.enabled}
							canSwitch={row.canSwitch}
							label={m.aiAccessSwitchFor({ conference: row.title })}
							showLabel={false}
						/>
					</div>
				</li>
			{:else}
				<li class="text-base-content/60 px-4 py-3 text-sm">{m.aiAccessConferencesEmpty()}</li>
			{/each}
		</ul>
	</section>

	<details class="collapse-arrow bg-base-200 rounded-box collapse" bind:open={logOpen}>
		<summary class="collapse-title font-semibold">{m.aiAccessMyLogTitle()}</summary>
		<div class="collapse-content flex flex-col gap-2">
			<p class="text-sm opacity-70">{m.aiAccessMyLogDescription()}</p>
			{#if logOpen}
				<AiAuditLog userId={user.sub} />
			{/if}
		</div>
	</details>
</div>
