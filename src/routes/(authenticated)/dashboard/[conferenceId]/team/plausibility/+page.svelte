<script lang="ts">
	import { untrack } from 'svelte';
	import { m } from '#lib/paraglide/messages';
	import { fetchAllLive } from '#lib/api/allRows';
	import { client } from '#lib/api/rumbleClient/client';
	import { openUserCard } from '#lib/components/userCard/userCardState.svelte.js';
	import formatNames from '#lib/helpers/formatNames';
	import { ageBands, DUPLICATE_THRESHOLD } from '#lib/helpers/plausibilityRules';
	import { ageLimitsText } from '#lib/helpers/ageRangeText';
	import PlausibilityCheck from './PlausibilityCheck.svelte';
	import PossibleDuplicates from './PossibleDuplicates.svelte';
	import { duplicatesOfConference } from './possibleDuplicatesWhere';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();
	const conferenceId = untrack(() => params.conferenceId);

	/** Asked for in parts: a list answers at most 1000 rows. */
	async function fetchNames(ids: readonly string[]) {
		const parts = Array.from({ length: Math.ceil(ids.length / 500) }, (_, part) =>
			ids.slice(part * 500, (part + 1) * 500)
		);
		const users = await Promise.all(
			parts.map((part) =>
				client.query.users({
					__args: { where: { id: { in: part } } },
					givenName: true,
					familyName: true
				})
			)
		);
		return new Map(
			users.flatMap((rows) =>
				rows.map(({ id, givenName, familyName }) => [id, formatNames({ givenName, familyName })])
			)
		);
	}
	const openPairs = { ...duplicatesOfConference(conferenceId), status: { eq: 'OPEN' as const } };
	const accountName = { givenName: true, familyName: true } as const;

	const [plausibility, readOpenPairs, limits] = $derived(
		await Promise.all([
			client.query.conferencePlausibility({
				__args: { conferenceId },
				dataMissing: true,
				shouldBeSupervisor: true,
				shouldNotBeSupervisor: true,
				tooOldUsers: true,
				tooYoungUsers: true
			}),
			fetchAllLive({
				count: () => client.query.possibleDuplicatesCount({ __args: { where: openPairs } }),
				page: (page) =>
					client.subscribe.possibleDuplicates({
						__args: { where: openPairs, orderBy: { id: 'asc' }, ...page },
						user: accountName,
						candidate: accountName
					})
			}),
			client.subscribe.conference({
				__args: { id: conferenceId },
				participantMinAge: true,
				participantMaxAge: true,
				supervisorMinAge: true
			})
		])
	);
	const ageLimits = $derived({
		participantMinAge: limits.participantMinAge ?? null,
		participantMaxAge: limits.participantMaxAge ?? null,
		supervisorMinAge: limits.supervisorMinAge ?? null
	});
	const limitsText = $derived(ageLimitsText(ageLimits));
	const bands = $derived(ageBands(ageLimits));

	/** Everybody the checks found, by id. */
	const foundIds = $derived([
		...new Set([
			...plausibility.dataMissing,
			...plausibility.shouldBeSupervisor,
			...plausibility.shouldNotBeSupervisor,
			...plausibility.tooOldUsers,
			...plausibility.tooYoungUsers
		])
	]);
	const names = $derived(await fetchNames(foundIds));

	const people = (ids: readonly string[]) => ids.map((id) => ({ id, label: names.get(id) ?? '' }));

	/**
	 * Each check with the rule the API applied (`conferencePlausibility`) and who it found; an age
	 * check the conference's limits switch off (or make impossible) is left out.
	 */
	const userChecks = $derived(
		[
			bands.tooYoung?.lt !== undefined && {
				headline: m.plausibilityTooYoung(),
				rule: m.plausibilityRuleTooYoung({ age: bands.tooYoung.lt }),
				entries: people(plausibility.tooYoungUsers)
			},
			bands.tooOld?.gte !== undefined &&
				bands.tooOld.lt !== undefined && {
					headline: m.plausibilityTooOld(),
					rule: m.plausibilityRuleTooOld({
						max: bands.tooOld.gte - 1,
						supervisorMin: bands.tooOld.lt
					}),
					entries: people(plausibility.tooOldUsers)
				},
			bands.shouldBeSupervisor?.gte !== undefined && {
				headline: m.plausibilityShouldBeSupervisor(),
				rule: m.plausibilityRuleShouldBeSupervisor({ age: bands.shouldBeSupervisor.gte }),
				entries: people(plausibility.shouldBeSupervisor)
			},
			bands.shouldNotBeSupervisor?.lt !== undefined && {
				headline: m.plausibilityShouldNotBeSupervisor(),
				rule: m.plausibilityRuleShouldNotBeSupervisor({ age: bands.shouldNotBeSupervisor.lt }),
				entries: people(plausibility.shouldNotBeSupervisor)
			},
			{
				headline: m.plausibilityIncompleteOrInvalidData(),
				rule: m.plausibilityRuleIncompleteData(),
				entries: people(plausibility.dataMissing)
			}
		].filter((check) => check !== false)
	);

	const duplicateEntries = $derived(
		readOpenPairs().map((pair) => ({
			id: pair.id,
			label: `${formatNames({ givenName: pair.user.givenName, familyName: pair.user.familyName })} ↔ ${formatNames({ givenName: pair.candidate.givenName, familyName: pair.candidate.familyName })}`
		}))
	);

	/** A pair is decided further down, so its entry leads to the pair. */
	const showPair = (id: string) =>
		document.getElementById(`pair-${id}`)?.scrollIntoView({ behavior: 'smooth' });
</script>

<div class="flex flex-col gap-6 py-4 sm:p-6">
	<p class="text-base-content/70 text-sm" data-tour="team.plausibility.age-limits">
		<i aria-hidden="true" class="ph-duotone ph-cake mr-1"></i>
		{limitsText ? m.plausibilityAgeLimits({ limits: limitsText }) : m.plausibilityAgeLimitsOff()}
	</p>
	<div
		class="grid items-start gap-4 md:grid-cols-2 2xl:grid-cols-3"
		data-tour="team.plausibility.checks"
	>
		{#each userChecks as check (check.headline)}
			<PlausibilityCheck {...check} onSelect={openUserCard} />
		{/each}
		<PlausibilityCheck
			headline={m.plausibilityPossibleDuplicates()}
			rule={m.plausibilityRuleDuplicates({ score: Math.round(DUPLICATE_THRESHOLD * 100) })}
			entries={duplicateEntries}
			onSelect={showPair}
		/>
	</div>

	<PossibleDuplicates {conferenceId} />
</div>
