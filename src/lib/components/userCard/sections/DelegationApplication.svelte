<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { client } from '#lib/api/rumbleClient/client';
	import { fetchTeamAccess } from '#lib/api/teamAccess';
	import { acceptsApplications } from '#lib/helpers/applicationReadiness';
	import { canManageParticipants } from '#lib/helpers/teamAccess';
	import { genericPromiseToastMessages } from '#lib/utils/toast';
	import { getFullTranslatedCountryNameFromISO3Code } from '#lib/utils/nationTranslationHelper.svelte.js';
	import { toast } from 'svelte-sonner';
	import ApplicationReview from './ApplicationReview.svelte';
	import ApplicationStatusActions from './ApplicationStatusActions.svelte';
	import ApplicationTexts from './ApplicationTexts.svelte';
	import WishList from './WishList.svelte';
	import Section from '../ui/Section.svelte';
	import { delegationWishes, type Wish } from './wishes';

	/**
	 * What a delegation applied with, in its own words too, and what the team made of it.
	 */
	interface Props {
		delegationId: string;
		conferenceId: string;
	}

	let { delegationId, conferenceId }: Props = $props();

	async function fetchApplication({
		delegationId,
		conferenceId
	}: {
		delegationId: string;
		conferenceId: string;
	}) {
		const [delegation, conference, access] = await Promise.all([
			client.liveQuery.delegation({
				__args: { id: delegationId },
				id: true,
				applied: true,
				appliedForRoles: {
					id: true,
					rank: true,
					role: {
						kind: true,
						name: true,
						icon: true,
						nation: { alpha2Code: true, alpha3Code: true }
					}
				}
			}),
			client.liveQuery.conference({
				__args: { id: conferenceId },
				id: true,
				state: true,
				applicationDeadline: true,
				registrationDeadlineGracePeriodMinutes: true
			}),
			fetchTeamAccess(conferenceId)
		]);
		return { delegation, conference, canChange: canManageParticipants(access) };
	}

	const data = $derived(await fetchApplication({ delegationId, conferenceId }));
	const delegation = $derived(data.delegation);
	const conference = $derived(data.conference);
	const wishes = $derived(
		delegationWishes({
			applications: delegation.appliedForRoles,
			countryName: getFullTranslatedCountryNameFromISO3Code
		})
	);

	const setApplied = (applied: boolean) =>
		Promise.resolve(
			client.mutate.updateDelegation({
				__args: { id: delegationId, applied },
				id: true,
				applied: true
			})
		);

	let changingWishes = $state(false);

	/** Runs one change of the wishes with its toast; the buttons wait meanwhile. */
	async function changeWishes(change: () => Promise<unknown>) {
		changingWishes = true;
		try {
			const promise = change();
			toast.promise(promise, genericPromiseToastMessages);
			await promise;
		} finally {
			changingWishes = false;
		}
	}

	const removeWish = (wish: Wish) =>
		changeWishes(() =>
			Promise.resolve(client.mutate.deleteRoleApplication({ __args: { id: wish.id } }))
		);

	const moveWishUp = (wish: Wish, above: Wish) =>
		changeWishes(() =>
			Promise.resolve(
				client.mutate.swapRoleApplicationRanks({
					__args: { firstRoleApplicationId: wish.id, secondRoleApplicationId: above.id },
					id: true,
					rank: true
				})
			)
		);
</script>

<Section icon="note-pencil" title={m.userCardTabRegistration()} columns>
	{#snippet actions()}
		<ApplicationStatusActions
			applied={delegation.applied}
			canChange={data.canChange}
			acceptsApplications={acceptsApplications({ conference })}
			registrationStage={conference.state === 'PARTICIPANT_REGISTRATION'}
			{setApplied}
		/>
	{/snippet}
	<div class="min-w-0">
		<WishList {wishes} onRemove={removeWish} onMoveUp={moveWishUp} busy={changingWishes} />
		<ApplicationReview {conferenceId} applicationId={delegationId} kind="delegation" />
	</div>
	<ApplicationTexts {delegationId} />
</Section>
