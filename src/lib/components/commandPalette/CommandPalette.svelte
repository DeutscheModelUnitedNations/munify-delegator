<script lang="ts">
	import { fade, fly } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages';
	import { onDestroy, tick, untrack } from 'svelte';
	import Fuse from 'fuse.js';
	import {
		getCommandPaletteState,
		closeCommandPalette,
		toggleCommandPalette,
		registerCommandPalette
	} from './commandPaletteState.svelte';
	import { openUserCard } from '#lib/components/userCard/userCardState.svelte.js';
	import type { TeamAccess } from '#lib/helpers/teamAccess';
	import {
		conferenceSwitchPath,
		mayOpenTeamRoute,
		teamRelativePath,
		teamRoutes
	} from '#lib/data/teamRoutes';
	import { fetchMyTeamRoles, fetchSelectableConferences } from '#lib/api/conferenceSelector';
	import { getCurrentUser } from '#lib/state/currentUser.svelte.js';
	import { logger } from '#lib/logger';
	import {
		getAllPages,
		getConfigEntries,
		manualPaletteEntry,
		matchesManual,
		type PageEntry,
		type ConfigEntry
	} from './pageRegistry';
	import {
		describeItem,
		flattenResults,
		resultTarget,
		searchHint,
		steppedIndex,
		type ResultItem
	} from './commandPaletteItems';
	import { searchConference } from './commandPaletteSearch';
	import { matchConferences } from './conferenceResults';
	import CommandPaletteItem from './CommandPaletteItem.svelte';
	import NametagSuggestions from './NametagSuggestions.svelte';
	import CommandPaletteResultGroup from './CommandPaletteResultGroup.svelte';
	import Kbd from '#lib/components/Kbd.svelte';
	import QuickScan from '#lib/components/scanner/QuickScan.svelte';
	import {
		consumeHandoff,
		getAvailableHandoff,
		getSearchHistory,
		recordScan,
		recordSearch,
		type SearchHistoryEntry
	} from './searchHistory.svelte';

	interface Props {
		conferenceId: string;
		/** What the caller may open; the page entries are filtered by it */
		access: TeamAccess;
	}

	let { conferenceId, access }: Props = $props();

	const paletteState = getCommandPaletteState();

	$effect(registerCommandPalette);

	let searchInput = $state('');
	let activeIndex = $state(0);
	let searchLoading = $state(false);
	let inputEl = $state<HTMLInputElement | null>(null);
	let scanning = $state(false);
	let debounceTimer: ReturnType<typeof setTimeout> | null = null;

	// Page search (client-side with Fuse.js)
	const pages = $derived(getAllPages({ conferenceId, access }));
	const fuse = $derived(
		new Fuse(pages, {
			keys: [
				{ name: 'title', getFn: (item: PageEntry) => item.title(), weight: 2 },
				{ name: 'keywords', weight: 1 }
			],
			threshold: 0.4
		})
	);

	// The manual's page about the page on screen, offered when the search is empty or asks for help
	const manualEntry = $derived(manualPaletteEntry(page.route.id));
	const manualResults = $derived(matchesManual(searchInput) ? [manualEntry] : []);

	let pageResults = $derived.by(() => {
		if (!searchInput.trim()) {
			// Show top 5 pages as quick navigation
			return pages.slice(0, 5);
		}
		return fuse.search(searchInput).map((r) => r.item);
	});

	// Configuration search (client-side with Fuse.js)
	const configEntries = getConfigEntries();
	const configFuse = new Fuse(configEntries, {
		keys: [
			{ name: 'title', getFn: (item: ConfigEntry) => item.title(), weight: 2 },
			{ name: 'section', getFn: (item: ConfigEntry) => item.section(), weight: 1.5 },
			{ name: 'keywords', weight: 1 }
		],
		threshold: 0.4
	});

	let configResults = $derived.by(() => {
		if (!searchInput.trim()) return [];
		return configFuse.search(searchInput).map((r) => r.item);
	});

	// Other conferences, to switch to by keyboard. Fetched once the palette opens, not with every
	// page: the breadcrumb's conference switcher asks the same, so it is usually in the cache.
	const currentUser = await getCurrentUser();
	const switchable = $derived(paletteState.isOpen ? await fetchSwitchable() : undefined);

	async function fetchSwitchable() {
		try {
			const [conferences, teamRoles] = await Promise.all([
				fetchSelectableConferences(),
				fetchMyTeamRoles(currentUser.sub)
			]);
			return { conferences, teamRoles };
		} catch (error) {
			// The rest of the palette works without them
			logger.warn('Loading the conferences to switch to failed', error);
			return undefined;
		}
	}

	// Switching keeps the open team page where the caller may open it there, like the breadcrumb
	const relativePath = $derived(teamRelativePath({ pathname: page.url.pathname, conferenceId }));
	let conferenceResults = $derived.by(() => {
		if (!switchable) return [];
		const { conferences, teamRoles } = switchable;
		return matchConferences({ conferences, currentId: conferenceId, search: searchInput }).map(
			(conference) => ({
				id: conference.id,
				title: conference.title,
				startConference: conference.startConference,
				href: resolve(
					conferenceSwitchPath({
						targetId: conference.id,
						relativePath,
						teamRoles,
						isAdmin: currentUser.isAdmin
					})
				)
			})
		);
	});

	type SearchResults = Awaited<ReturnType<typeof searchConference>>;

	let userResults = $state<SearchResults['users']>([]);
	let delegationResults = $state<SearchResults['delegations']>([]);
	let schoolResults = $state<SearchResults['schools']>([]);
	let foreignUserResults = $state<SearchResults['foreignUsers']>([]);
	let transactionResults = $state<SearchResults['transactions']>([]);
	let seatResults = $state<SearchResults['seats']>([]);
	let committeeResults = $state<SearchResults['committees']>([]);

	// Combined flat list for keyboard navigation
	let flatList = $derived(
		flattenResults({
			conferences: conferenceResults,
			users: userResults,
			delegations: delegationResults,
			schools: schoolResults,
			seats: seatResults,
			committees: committeeResults,
			transactions: transactionResults,
			pages: pageResults,
			configs: configResults,
			foreignUsers: foreignUserResults,
			manual: manualResults
		})
	);

	// A school result opens its page, so only those who may open the schools page are offered any
	const withSchools = $derived(
		teamRoutes.some((route) => route.id === 'schools' && mayOpenTeamRoute({ route, access }))
	);

	// Debounced server search — called from oninput handler, not from $effect
	function triggerServerSearch(term: string) {
		if (debounceTimer) clearTimeout(debounceTimer);

		if (term.trim().length < 2) {
			userResults = [];
			delegationResults = [];
			schoolResults = [];
			transactionResults = [];
			seatResults = [];
			committeeResults = [];
			foreignUserResults = [];
			searchLoading = false;
			activeIndex = 0;
			return;
		}

		searchLoading = true;
		debounceTimer = setTimeout(async () => {
			try {
				const result = await searchConference({ conferenceId, searchTerm: term, withSchools });
				userResults = result.users;
				delegationResults = result.delegations;
				schoolResults = result.schools;
				foreignUserResults = result.foreignUsers;
				transactionResults = result.transactions;
				seatResults = result.seats;
				committeeResults = result.committees;
			} finally {
				searchLoading = false;
				activeIndex = 0;
			}
		}, 300);
	}

	function handleInput() {
		triggerServerSearch(searchInput);
	}

	// Focus input when opened, reset state when closed
	$effect(() => {
		if (paletteState.isOpen) {
			tick().then(() => inputEl?.focus());
		} else {
			untrack(() => {
				searchInput = '';
				scanning = false;
				userResults = [];
				transactionResults = [];
				seatResults = [];
				committeeResults = [];
				delegationResults = [];
				schoolResults = [];
				foreignUserResults = [];
				activeIndex = 0;
				searchLoading = false;
			});
		}
	});

	/**
	 * A scanned code opens the person it stands for, checked the way the scanners check it: the
	 * nametag, the application documents and a printed nametag's barcode. The verdict already
	 * decided the code is one: a signed code's user id is the account's OIDC subject, which need not
	 * look like an id at all (`dev-team-pm`, Logto's twelve characters).
	 */
	function handleScan({ userId }: { userId: string }) {
		scanning = false;
		void recordScan({ conferenceId, userId });
		closeCommandPalette();
		openUserCard(userId);
	}

	/** Someone who just scanned the counter's QR code; their card opens, as after a scan. */
	function openSuggestion({ userId, name }: { userId: string; name: string }) {
		void recordSearch({ conferenceId, resultId: userId, label: name });
		closeCommandPalette();
		openUserCard(userId);
	}

	const handoff = $derived(getAvailableHandoff());

	/** Pastes a past result's id into the search, which then finds it again. */
	function runEntry(entry: SearchHistoryEntry) {
		searchInput = entry.resultId;
		triggerServerSearch(entry.resultId);
		inputEl?.focus();
	}

	/** The hint chip: runs the search another device just made. */
	function takeOverHandoff() {
		const entry = handoff;
		if (!entry) return;
		// Taking it over hides the row, which clears `handoff`: read it before that happens.
		consumeHandoff(entry.id);
		runEntry(entry);
	}

	/** Shown while the search is empty. */
	const history = $derived(
		searchInput.trim() ? [] : getSearchHistory().filter((entry) => entry.id !== handoff?.id)
	);

	function selectItem(item: ResultItem) {
		// The history is the conference's own and finds results again by id: a switch is neither
		if (item.type !== 'conference') {
			void recordSearch({
				conferenceId,
				resultId: item.data.id,
				label: describeItem(item).primary
			});
		}
		closeCommandPalette();
		const target = resultTarget({ item, conferenceId });
		if ('userId' in target) {
			openUserCard(target.userId);
		} else if ('newTab' in target) {
			window.open(target.newTab, '_blank', 'noopener');
		} else goto(target.href);
	}

	function selectActive() {
		const item = flatList[activeIndex];
		if (item) selectItem(item);
	}

	function moveActive(index: number | undefined) {
		if (index === undefined) return;
		activeIndex = index;
		scrollActiveIntoView();
	}

	const handledKeys = ['ArrowDown', 'ArrowUp', 'Enter', 'Escape'];

	function handleKeydown(e: KeyboardEvent) {
		if (!handledKeys.includes(e.key)) return;
		e.preventDefault();
		if (e.key === 'Escape') closeCommandPalette();
		else if (e.key === 'Enter') selectActive();
		else moveActive(steppedIndex({ key: e.key, activeIndex, count: flatList.length }));
	}

	function scrollActiveIntoView() {
		tick().then(() => {
			const el = document.querySelector('[data-command-palette-active="true"]');
			el?.scrollIntoView({ block: 'nearest' });
		});
	}

	/** The heading of each result group; server-searched groups show the spinner while searching. */
	const groupHeadings: Record<
		ResultItem['type'],
		{ title: () => string; icon: string; fromServer: boolean }
	> = {
		conference: { title: m.commandPaletteConferences, icon: 'ph-flag', fromServer: false },
		user: { title: m.commandPaletteUsers, icon: 'ph-users', fromServer: true },
		delegation: {
			title: m.commandPaletteDelegations,
			icon: 'ph-user-focus',
			fromServer: true
		},
		school: { title: m.schools, icon: 'ph-graduation-cap', fromServer: true },
		seat: { title: m.seats, icon: 'ph-chair', fromServer: true },
		committee: { title: m.committees, icon: 'ph-lectern', fromServer: true },
		transaction: { title: m.payment, icon: 'ph-money-wavy', fromServer: true },
		page: { title: m.commandPalettePages, icon: 'ph-file', fromServer: false },
		config: { title: m.commandPaletteConfiguration, icon: 'ph-gear-six', fromServer: false },
		foreignUser: { title: m.commandPaletteForeignUsers, icon: 'ph-user-minus', fromServer: false },
		manual: { title: m.help, icon: 'ph-question', fromServer: false }
	};

	/** `flatList` cut into its groups, each item with its index in the flat list. */
	let groups = $derived.by(() => {
		const result: {
			type: ResultItem['type'];
			items: { item: ResultItem; index: number }[];
		}[] = [];
		flatList.forEach((item, index) => {
			const last = result.at(-1);
			if (last?.type === item.type) last.items.push({ item, index });
			else result.push({ type: item.type, items: [{ item, index }] });
		});
		return result;
	});

	const searchTerm = $derived(searchInput.trim());

	/** The note under the results: too short a term, or nothing found for a long enough one. */
	const hint = $derived(searchHint({ searchTerm, resultCount: flatList.length, searchLoading }));

	// Global Ctrl+K / Cmd+K shortcut via native listener for reliability
	function handleGlobalKeydown(e: KeyboardEvent) {
		if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
			e.preventDefault();
			e.stopPropagation();
			toggleCommandPalette();
		}
	}

	onDestroy(() => {
		if (debounceTimer) clearTimeout(debounceTimer);
	});
</script>

<!-- fallow-ignore-next-line complexity -->
<svelte:document onkeydowncapture={handleGlobalKeydown} />

{#if paletteState.isOpen}
	<!-- Backdrop -->
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class="fixed inset-0 z-50 flex justify-center bg-black/40 max-sm:px-2"
		onkeydown={handleKeydown}
		onclick={() => closeCommandPalette()}
		transition:fade={{ duration: 120 }}
	>
		<!-- Panel -->
		<!-- svelte-ignore a11y_click_events_have_key_events -->
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div
			class="border-base-300 bg-base-100 rounded-box mt-4 h-fit w-full max-w-xl border shadow-2xl sm:mt-[15vh]"
			onclick={(e) => e.stopPropagation()}
			transition:fly={{ y: -12, duration: 150, easing: cubicOut }}
		>
			<!-- Search input -->
			<div class="border-base-300 flex items-center gap-3 border-b px-4 py-3">
				<i aria-hidden="true" class="ph-duotone ph-magnifying-glass text-base-content/40"></i>
				<input
					bind:this={inputEl}
					bind:value={searchInput}
					oninput={handleInput}
					type="text"
					class="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-base-content/40 max-sm:text-base"
					placeholder={m.commandPalettePlaceholder()}
				/>
				<button
					class="btn btn-ghost btn-xs btn-square max-sm:btn-sm {scanning ? 'btn-active' : ''}"
					onclick={() => (scanning = !scanning)}
					aria-label={m.quickScan()}
					title={m.quickScan()}
				>
					<i aria-hidden="true" class="ph-duotone ph-camera"></i>
				</button>
				<span class="max-sm:hidden"><Kbd hotkey="Esc" size="xs" /></span>
			</div>

			{#if scanning}
				<div class="border-base-300 border-b p-2">
					<QuickScan
						acceptance={{ conferenceId, kinds: ['live', 'print'], printedNametags: true }}
						onscan={handleScan}
						onclose={() => (scanning = false)}
					/>
				</div>
			{/if}

			<!-- Results -->
			<div class="max-h-80 overflow-y-auto p-1" role="listbox">
				{#if userResults.length === 0 && searchLoading && searchTerm.length >= 2}
					<CommandPaletteResultGroup title={m.commandPaletteUsers()} icon="ph-users" loading={true}>
						<div class="px-3 py-2 text-sm text-base-content/40"></div>
					</CommandPaletteResultGroup>
				{/if}

				{#if !searchTerm}
					<!-- An extra: the search opens without waiting for it and works without it -->
					<svelte:boundary
						onerror={(error) => logger.warn('Loading the nametag suggestions failed', error)}
					>
						<NametagSuggestions {conferenceId} onselect={openSuggestion} />
						{#snippet pending()}{/snippet}
						{#snippet failed()}{/snippet}
					</svelte:boundary>
				{/if}

				{#if handoff}
					<CommandPaletteItem
						icon="ph-device-mobile"
						primary={handoff.label}
						secondary={m.searchHandoffAvailable()}
						active={false}
						highlight
						onclick={takeOverHandoff}
					/>
				{/if}

				{#if history.length > 0}
					<CommandPaletteResultGroup title={m.searchHistory()} icon="ph-clock-counter-clockwise">
						{#each history as entry (entry.id)}
							<CommandPaletteItem
								icon="ph-clock-counter-clockwise"
								primary={entry.label}
								active={false}
								onclick={() => runEntry(entry)}
							/>
						{/each}
					</CommandPaletteResultGroup>
				{/if}

				{#each groups as group (group.type)}
					{@const heading = groupHeadings[group.type]}
					<CommandPaletteResultGroup
						title={heading.title()}
						icon={heading.icon}
						loading={heading.fromServer && searchLoading}
					>
						{#each group.items as { item, index } (item.data.id)}
							<div data-command-palette-active={index === activeIndex}>
								<CommandPaletteItem
									{...describeItem(item)}
									active={index === activeIndex}
									onclick={() => selectItem(item)}
								/>
							</div>
						{/each}
					</CommandPaletteResultGroup>
				{/each}

				{#if hint}
					<div class="px-4 py-8 text-center text-sm text-base-content/40">
						{hint}
					</div>
				{/if}
			</div>
		</div>
	</div>
{/if}
