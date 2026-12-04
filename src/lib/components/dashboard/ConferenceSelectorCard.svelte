<script lang="ts">
	import { resolve } from '$app/paths';
	import { m } from '#lib/paraglide/messages';
	import { getLocale } from '#lib/paraglide/runtime';
	import defaultImage from '#assets/dmun-stock/bw1.jpg';
	import { client } from '#lib/api/rumbleClient/client';
	import { fetchMyParticipations } from './myParticipations';
	import { getRegistrationStatus } from '#lib/utils/registrationStatus';
	import { getOptionalCurrentUser } from '#lib/state/currentUser.svelte.js';
	import {
		conferenceStateIcon,
		conferenceStateLabel
	} from '../../../routes/(authenticated)/dashboard/conferenceGroups';
	import { participationOf, roleText } from './myConferenceCardParticipation';
	import {
		conferenceLanguageName,
		normalizeConferenceLanguage
	} from '#lib/helpers/conferenceLanguage';

	interface Props {
		conferenceId: string;
		/** Past conferences recede, so the ones still to come stand out. */
		muted?: boolean;
	}

	let { conferenceId, muted = false }: Props = $props();

	const currentUser = await getOptionalCurrentUser();

	// Through the list query, not `conference(id)`: the list the dashboard groups by was read a
	// moment ago, and a conference the caller no longer reads by now (it left registration, it was
	// deleted) answers `conference(id)` with NOT_FOUND, which failed the whole dashboard (#596). The
	// list answers nothing instead, the card stays empty, and the live query brings it back if the
	// conference shows again.
	const [conferences, myParticipations] = $derived(
		await Promise.all([
			client.liveQuery.conferences({
				__args: { where: { id: { eq: conferenceId } } },
				title: true,
				longTitle: true,
				location: true,
				language: true,
				imageFile: { url: true },
				state: true,
				startConference: true,
				endConference: true,
				applicationDeadline: true
			}),
			currentUser ? fetchMyParticipations(currentUser.sub) : undefined
		])
	);
	const conference = $derived(conferences.at(0));
	const myParticipation = $derived(myParticipations?.in(conferenceId));

	const participation = $derived(
		conference &&
			participationOf({
				myParticipation,
				supervisedStudents: undefined,
				conferenceState: conference.state
			})
	);

	/** What the caller is here, if anything. A supervisor's students are not worth a query on a card. */
	const roleLabel = $derived(
		participation &&
			(myParticipation?.supervisor && participation.type === 'unknown'
				? m.supervisor()
				: roleText(participation))
	);
	const takesPart = $derived(!!roleLabel);

	// Someone without a part in a conference can only do one thing there: apply, while that is possible.
	const canApply = $derived(
		!!conference &&
			!takesPart &&
			!currentUser?.isAdmin &&
			['OPEN', 'WAITING_LIST'].includes(
				getRegistrationStatus({
					conferenceState: conference.state,
					applicationDeadline: new Date(conference.applicationDeadline)
				})
			)
	);

	const href = $derived(resolve('/(authenticated)/dashboard/[conferenceId]', { conferenceId }));

	const language = $derived(
		conference &&
			conferenceLanguageName({
				language: normalizeConferenceLanguage(conference.language),
				inLocale: getLocale()
			})
	);

	const dateOptions: Intl.DateTimeFormatOptions = {
		year: 'numeric',
		month: 'short',
		day: 'numeric'
	};
	const dateRange = $derived(
		conference &&
			`${conference.startConference.toLocaleDateString(getLocale(), dateOptions)} – ${conference.endConference.toLocaleDateString(getLocale(), dateOptions)}`
	);
</script>

{#if conference}
	<a
		{href}
		class="group card bg-base-100 border-base-200 image-full relative h-60 overflow-hidden border shadow-md transition-all duration-300 hover:-translate-y-1 hover:shadow-xl {muted
			? 'opacity-70 hover:opacity-100'
			: ''}"
	>
		<figure>
			<img
				src={conference.imageFile?.url || defaultImage}
				alt=""
				class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 {muted
					? 'grayscale'
					: ''}"
			/>
		</figure>
		<div class="card-body justify-between p-5">
			<div class="flex flex-wrap items-start justify-between gap-2">
				{#if takesPart}
					<div class="badge badge-neutral badge-sm gap-1.5 font-medium">
						<i aria-hidden="true" class="ph-duotone ph-identification-badge text-xs"></i>
						{roleLabel}
					</div>
				{:else}
					<div></div>
				{/if}
				<div class="flex shrink-0 flex-wrap justify-end gap-2">
					<div
						class="badge badge-sm gap-1.5 border-white/30 bg-white/90 font-medium text-black"
						title={m.conferenceLanguage()}
					>
						<i aria-hidden="true" class="ph-duotone ph-translate text-xs"></i>
						<span class="sr-only">{m.conferenceLanguage()}:</span>
						{language}
					</div>
					<div class="badge badge-primary badge-sm gap-1.5 font-medium">
						<i aria-hidden="true" class="{conferenceStateIcon(conference.state)} text-xs"></i>
						{conferenceStateLabel(conference.state)}
					</div>
				</div>
			</div>

			<div class="flex flex-col gap-2">
				<div>
					<h3 class="card-title text-xl leading-tight text-white">{conference.title}</h3>
					{#if conference.longTitle}
						<p class="line-clamp-1 text-sm text-white/80">{conference.longTitle}</p>
					{/if}
				</div>
				<div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-white/80">
					<span class="flex items-center gap-1.5">
						<i aria-hidden="true" class="ph-duotone ph-calendar-blank text-xs"></i>
						{dateRange}
					</span>
					{#if conference.location}
						<span class="flex items-center gap-1.5">
							<i aria-hidden="true" class="ph-duotone ph-map-pin text-xs"></i>
							{conference.location}
						</span>
					{/if}
				</div>
				<span class="flex items-center gap-2 text-sm font-medium text-white">
					{canApply ? m.signup() : m.goToDashboard()}
					<i
						aria-hidden="true"
						class="ph-duotone ph-arrow-right transition-transform group-hover:translate-x-1"
					></i>
				</span>
			</div>
		</div>
	</a>
{/if}
