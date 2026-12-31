<!--
	@component
	The team's overview of a conference: what waits for the caller in the
	parts of the team they may open (inboxes, reports, possible duplicates, school merges, the waiting
	list, mails due or failed, announcement drafts, papers to review, agenda items asking for review
	help, post possibly lost), one tile each, linking to where it is done. Only what the caller may open is asked
	for. Live, apart from the mails, which the API works out on asking.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { client, type EmailKindEnum } from '#lib/api/rumbleClient/client';
	import { fetchTeamAccess } from '#lib/api/teamAccess';
	import { fetchChatCounts } from '#lib/api/chats';
	import { fetchOpenEmails } from '#lib/api/openEmails';
	import DashboardLinkCard from '#lib/components/dashboard/DashboardLinkCard.svelte';
	import { EMAIL_GROUPS, isAlwaysSent } from '#lib/helpers/emailKinds';
	import { m } from '#lib/paraglide/messages';
	import { liveCount } from '#lib/api/liveCount';
	import { fetchCanOpenPaperHub } from '../../paperhub/myPaperHubRoles';
	import { duplicatesOfConference } from '../../team/plausibility/possibleDuplicatesWhere';
	import { mayAskFor, waitingItems, type WaitingCounts } from '#lib/data/teamWaiting';

	let {
		conferenceId,
		hide = []
	}: {
		conferenceId: string;
		/** Tiles a widget of the overview already shows */
		hide?: readonly (keyof WaitingCounts)[];
	} = $props();

	/** Every kind the team sends, apart from those that go out where they happen */
	const SENT_KINDS: EmailKindEnum[] = EMAIL_GROUPS.flatMap((group) => group.kinds).filter(
		(kind) => !isAlwaysSent(kind)
	);

	const access = $derived({
		...(await fetchTeamAccess(conferenceId)),
		// A snapshot of a boolean, decided the same way as the team navigation's paper hub entry
		canSeePaperHub: await fetchCanOpenPaperHub(conferenceId)
	});

	const papersWith = (status: 'SUBMITTED' | 'REVISED') =>
		liveCount(
			client.subscribe.papersCount({
				__args: { where: { conference: { id: { eq: conferenceId } }, status: { eq: status } } }
			})
		);

	/** Of what the caller may not ask for */
	const none = { current: 0 };

	const [
		chatCounts,
		duplicates,
		suggestions,
		drafts,
		emails,
		submitted,
		revised,
		helpNeeded,
		waiting,
		failed,
		lostPost
	] = $derived(
		await Promise.all([
			fetchChatCounts(conferenceId),
			mayAskFor({ id: 'openDuplicates', access })
				? liveCount(
						client.subscribe.possibleDuplicatesCount({
							__args: { where: { ...duplicatesOfConference(conferenceId), status: { eq: 'OPEN' } } }
						})
					)
				: none,
			mayAskFor({ id: 'schoolSuggestions', access })
				? liveCount(
						client.subscribe.schoolSuggestionsCount({
							__args: { where: { conferenceId: { eq: conferenceId }, dismissed: { eq: false } } }
						})
					)
				: none,
			mayAskFor({ id: 'draftAnnouncements', access })
				? liveCount(
						client.subscribe.announcementsCount({
							__args: { where: { conferenceId: { eq: conferenceId }, status: { eq: 'DRAFT' } } }
						})
					)
				: none,
			// empty for whoever may not send the conference's mails
			fetchOpenEmails({ conferenceId, kinds: SENT_KINDS }),
			// A first review and one after a revision; zero for whoever does not review
			mayAskFor({ id: 'papersAwaitingReview', access }) ? papersWith('SUBMITTED') : none,
			mayAskFor({ id: 'papersAwaitingReview', access }) ? papersWith('REVISED') : none,
			mayAskFor({ id: 'reviewHelpNeeded', access })
				? liveCount(
						client.subscribe.committeeAgendaItemsCount({
							__args: {
								where: {
									committee: { conferenceId: { eq: conferenceId } },
									reviewHelpStatus: { eq: 'HELP_NEEDED' }
								}
							}
						})
					)
				: none,
			mayAskFor({ id: 'waitingList', access })
				? liveCount(
						client.subscribe.waitingListEntriesCount({
							__args: {
								where: {
									conferenceId: { eq: conferenceId },
									assignedAt: { isNull: true },
									hidden: { eq: false }
								}
							}
						})
					)
				: none,
			mayAskFor({ id: 'failedEmails', access })
				? liveCount(
						client.subscribe.emailLogsCount({
							__args: { where: { conferenceId: { eq: conferenceId }, status: { eq: 'FAILED' } } }
						})
					)
				: none,
			// worked out on asking, like the mails
			mayAskFor({ id: 'possiblyLostPost', access })
				? client.query
						.getConferenceStatistics({
							__args: { conferenceId },
							postalShipments: { possiblyLost: true }
						})
						.then((stats) => stats?.postalShipments?.possiblyLost ?? 0)
				: 0
		])
	);

	const counts = $derived<WaitingCounts>({
		unreadMessages: chatCounts.unreadInTeam,
		reportedChats: chatCounts.reported,
		openDuplicates: duplicates.current,
		schoolSuggestions: suggestions.current,
		// the job sends the kinds switched to automatic on its own
		openEmails: emails
			.filter((open) => !open.automatic)
			.reduce((total, open) => total + open.open, 0),
		draftAnnouncements: drafts.current,
		papersAwaitingReview: submitted.current + revised.current,
		reviewHelpNeeded: helpNeeded.current,
		waitingList: waiting.current,
		failedEmails: failed.current,
		possiblyLostPost: lostPost
	});
	const items = $derived(
		waitingItems({ counts, access }).filter((item) => !hide.includes(item.id))
	);
</script>

{#if items.length === 0}
	<p
		class="text-base-content/70 col-span-full flex items-center gap-2"
		data-testid="team-waiting-nothing"
	>
		<i aria-hidden="true" class="ph-duotone ph-check-circle text-success text-xl"></i>
		{m.teamWaitingNothing()}
	</p>
{:else}
	<!-- the tiles sit in the grid of the link cards that follow -->
	<div class="contents" data-testid="team-waiting">
		{#each items as item (item.id)}
			<DashboardLinkCard
				href={resolve(
					`dashboard/${conferenceId}/${item.route.path}${item.query ? `?${item.query}` : ''}`
				)}
				icon={item.route.icon}
				title={item.route.title()}
				description={item.label}
				badge={item.count}
				badgeType={item.id === 'failedEmails' ? 'error' : 'warning'}
			/>
		{/each}
	</div>
{/if}
