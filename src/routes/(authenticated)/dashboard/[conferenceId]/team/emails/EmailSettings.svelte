<script lang="ts">
	import { client } from '#lib/api/rumbleClient/client';
	import type { EmailkindEnum } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import { toast } from 'svelte-sonner';
	import Modal from '#lib/components/Modal.svelte';
	import {
		EMAIL_GROUPS,
		hasNoSwitch,
		kindApplies,
		REMINDER_GAP_DAYS,
		REMINDER_REPEAT_DAYS
	} from '#lib/helpers/emailKinds';
	import { fetchActiveChaseLink } from '#lib/api/chaseLink';
	import { emailGroupTitle, emailKindTexts } from '#lib/helpers/emailKindTexts';
	import EmailKindRow from './EmailKindRow.svelte';
	import EmailOpenSummary from './EmailOpenSummary.svelte';
	import EmailSkipModal from './EmailSkipModal.svelte';
	import EmailLog from './EmailLog.svelte';
	import EmailEditorModal from './EmailEditorModal.svelte';
	import EmailFooterCard from './EmailFooterCard.svelte';
	import EmailPaceCard from './EmailPaceCard.svelte';
	import SlackWorkspaceCard from './SlackWorkspaceCard.svelte';
	import EmailFooterForm from './EmailFooterForm.svelte';
	import EmailTextForm from './EmailTextForm.svelte';
	import { SvelteMap } from 'svelte/reactivity';
	import { genericPromiseToastMessages } from '#lib/utils/toast';

	interface Props {
		conferenceId: string;
	}

	let { conferenceId }: Props = $props();

	// the CHASE mail exists only while an instance is linked
	const chaseLink = $derived(await fetchActiveChaseLink());
	const groups = $derived(
		EMAIL_GROUPS.map((group) => ({
			id: group.id,
			kinds: group.kinds.filter((kind) =>
				kindApplies({ kind, chaseLinked: chaseLink !== undefined })
			)
		}))
	);

	const settings = $derived(
		await client.liveQuery.conferenceEmailSettings({
			__args: { where: { conferenceId: { eq: conferenceId } } },
			kind: true,
			enabled: true
		})
	);
	const stored = $derived(
		new Set(settings.filter((setting) => setting.enabled).map((setting) => setting.kind))
	);

	/** The kinds the conference wrote its own text for, in any language. */
	const texts = $derived(
		await client.liveQuery.conferenceEmailTexts({
			__args: { where: { conferenceId: { eq: conferenceId } } },
			kind: true
		})
	);
	const customized = $derived(new Set(texts.map((text) => text.kind)));

	// The counts are worked out from the log, not live: asked again after each switch saved.
	let revision = $state(0);
	const stats = $derived(
		await client.query.emailStats({
			__args: { conferenceId, revision },
			kind: true,
			sent: true,
			failed: true,
			skipped: true
		})
	);
	const statsOf = (kind: EmailkindEnum) => stats.find((row) => row.kind === kind);

	// What is still owed is worked out from the state and the log: asked again whenever the newest
	// log row changes (a mail sent or skipped, here or by the job), after a save, and after an action.
	const newestLogs = $derived(
		await client.liveQuery.emailLogs({
			__args: {
				where: { conferenceId: { eq: conferenceId } },
				orderBy: { updatedAt: 'desc' },
				limit: 1
			},
			id: true,
			updatedAt: true
		})
	);
	const newestLog = $derived(newestLogs[0]);
	const newestLogId = $derived(newestLog?.id);
	const newestLogAt = $derived(newestLog?.updatedAt.toISOString());
	let actions = $state(0);
	const openRevision = $derived(`${revision}:${actions}:${newestLogId}:${newestLogAt}`);
	const openCounts = $derived(
		await client.query.openEmailCounts({
			__args: { conferenceId, revision: openRevision },
			kind: true,
			open: true
		})
	);
	const openOf = (kind: EmailkindEnum) => openCounts.find((row) => row.kind === kind)?.open ?? 0;
	/** The kinds on the page with mails owed right now, for the summary above the lists. */
	const owed = $derived(groups.flatMap((group) => group.kinds).filter((kind) => openOf(kind) > 0));

	/** How many of a topic's switchable kinds go out by themselves, as the page holds them. */
	function automaticCount(kinds: readonly EmailkindEnum[]) {
		const switchable = kinds.filter((kind) => !hasNoSwitch(kind));
		return {
			on: switchable.filter(enabledOf).length,
			total: switchable.length
		};
	}

	/** A kind whose owed mails are being sent; the send runs on in the background. */
	let sending = $state<EmailkindEnum>();
	async function sendOpen(kind: EmailkindEnum) {
		sending = kind;
		try {
			const count = await client.mutate.sendOpenEmails({ __args: { conferenceId, kinds: [kind] } });
			toast.success(m.emailSendingStarted({ count: Number(count) }));
		} finally {
			sending = undefined;
			actions++;
		}
	}

	/** Kinds whose owed mails the team is asked to confirm never sending: one, or all owed. */
	let skipping = $state<{ kinds: EmailkindEnum[]; count: number }>();
	async function skipOpen() {
		const pending = skipping;
		skipping = undefined;
		if (!pending) return;
		try {
			const count = await client.mutate.skipOpenEmails({
				__args: { conferenceId, kinds: pending.kinds }
			});
			toast.success(m.emailSkippedToast({ count: Number(count) }));
		} finally {
			actions++;
		}
	}
	function skipAll() {
		skipping = {
			kinds: owed,
			count: owed.reduce((sum, kind) => sum + openOf(kind), 0)
		};
	}

	/**
	 * Switches on their way to the server, with the value they save: the switch shows it until the
	 * live settings catch up, and stays disabled meanwhile.
	 */
	const saving = new SvelteMap<EmailkindEnum, boolean>();
	$effect(() => {
		for (const [kind, on] of saving) if (stored.has(kind) === on) saving.delete(kind);
	});
	const enabledOf = (kind: EmailkindEnum) => saving.get(kind) ?? stored.has(kind);

	/** Saves a switch right away; switching on owes what the sweep then sends. */
	async function save({
		kind,
		enabled,
		notifyExisting
	}: {
		kind: EmailkindEnum;
		enabled: boolean;
		notifyExisting: boolean;
	}) {
		saving.set(kind, enabled);
		const promise = Promise.resolve(
			client.mutate.setConferenceEmailEnabled({
				__args: { conferenceId, kind, enabled, notifyExisting }
			})
		);
		toast.promise(promise, genericPromiseToastMessages);
		try {
			await promise;
		} catch {
			saving.delete(kind);
		} finally {
			revision++;
		}
	}

	/** A kind waiting for the team to say whether those it already applies to get it. */
	let confirming = $state<{ kind: EmailkindEnum; count: number }>();

	/**
	 * Switching on asks first whether those it already applies to get it; with nobody to ask about,
	 * it simply goes to whoever qualifies from now on. Switching off saves right away.
	 */
	function toggle({ kind, on }: { kind: EmailkindEnum; on: boolean }) {
		if (!on) return void save({ kind, enabled: false, notifyExisting: false });
		const count = openOf(kind);
		if (count > 0) confirming = { kind, count };
		else void save({ kind, enabled: true, notifyExisting: true });
	}

	function confirm(notifyExisting: boolean) {
		const pending = confirming;
		confirming = undefined;
		if (pending) void save({ kind: pending.kind, enabled: true, notifyExisting });
	}

	/** The kind whose text is being edited. */
	let editing = $state<EmailkindEnum>();
	let editingFooter = $state(false);
</script>

<div class="flex flex-col gap-6">
	<div class="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
		<!-- The mails, by topic: what most visits are about. -->
		<div class="flex flex-col gap-6">
			{#if owed.length > 0}
				<EmailOpenSummary {owed} {openOf} disabled={sending !== undefined} onskipall={skipAll} />
			{/if}

			{#each groups as group (group.id)}
				{@const automatic = automaticCount(group.kinds)}
				<section
					class="bg-base-100 rounded-box border-base-300 overflow-hidden border"
					aria-labelledby="email-group-{group.id}"
				>
					<header class="bg-base-200/60 flex flex-wrap items-baseline gap-x-3 gap-y-1 px-4 py-2">
						<h2 id="email-group-{group.id}" class="font-bold">
							{emailGroupTitle[group.id]()}
						</h2>
						{#if automatic.total > 0}
							<span class="text-base-content/60 text-xs">
								{m.emailGroupAutomaticCount(automatic)}
							</span>
						{/if}
						{#if group.id === 'reminders'}
							<p class="text-base-content/70 basis-full text-sm">
								{m.emailRemindersSpacing({
									days: REMINDER_GAP_DAYS,
									repeat: REMINDER_REPEAT_DAYS
								})}
							</p>
						{/if}
					</header>
					<ul class="divide-base-300 divide-y">
						{#each group.kinds as kind (kind)}
							<EmailKindRow
								{kind}
								enabled={enabledOf(kind)}
								saving={saving.has(kind)}
								customized={customized.has(kind)}
								counts={statsOf(kind)}
								open={openOf(kind)}
								sending={sending === kind}
								ontoggle={(on) => toggle({ kind, on })}
								onsend={() => sendOpen(kind)}
								onskip={() => (skipping = { kinds: [kind], count: openOf(kind) })}
								onedit={() => (editing = kind)}
							/>
						{/each}
					</ul>
				</section>
			{/each}
		</div>

		<!-- What holds for every mail: set up once, rarely touched. -->
		<aside
			class="bg-base-100 rounded-box border-base-300 flex flex-col gap-4 border p-4 xl:sticky xl:top-24"
			aria-labelledby="email-general-settings"
		>
			<h2 id="email-general-settings" class="font-bold">{m.emailGeneralSettings()}</h2>
			<EmailFooterCard {conferenceId} onedit={() => (editingFooter = true)} />
			<EmailPaceCard {conferenceId} />
			<SlackWorkspaceCard {conferenceId} />
		</aside>
	</div>

	<EmailLog {conferenceId} />
</div>

<Modal
	open={!!confirming}
	title={confirming ? m.emailSettingsEnableTitle({ count: confirming.count }) : ''}
	onclose={() => (confirming = undefined)}
>
	<p>{m.emailSettingsEnableText()}</p>
	{#snippet action()}
		<button class="btn" onclick={() => confirm(false)}>{m.emailSettingsEnableFuture()}</button>
		<button class="btn btn-primary" onclick={() => confirm(true)}>
			{m.emailSettingsEnableNotify({ count: confirming?.count ?? 0 })}
		</button>
	{/snippet}
</Modal>

<EmailSkipModal {skipping} {openOf} onclose={() => (skipping = undefined)} onconfirm={skipOpen} />

{#if editing}
	{@const kind = editing}
	<EmailEditorModal title={emailKindTexts(kind).title} onclose={() => (editing = undefined)}>
		{#snippet form(locale)}
			<EmailTextForm {conferenceId} {kind} {locale} />
		{/snippet}
	</EmailEditorModal>
{/if}

{#if editingFooter}
	<EmailEditorModal title={m.emailFooterTitle()} onclose={() => (editingFooter = false)}>
		{#snippet form(locale)}
			<EmailFooterForm {conferenceId} {locale} />
		{/snippet}
	</EmailEditorModal>
{/if}
