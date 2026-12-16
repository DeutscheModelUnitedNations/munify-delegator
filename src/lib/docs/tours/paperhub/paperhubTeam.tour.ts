import type { Tour } from '@deutschemodelunitednations/docs-kit';
import { m } from '#lib/paraglide/messages';

/**
 * The paper hub's start page in the team view (`PaperHubOverview.svelte`). The help button and
 * agenda item table anchors are set only inside the open committee and agenda item, so their steps
 * are skipped while everything is collapsed. It ends pointing to the notification settings in the
 * profile, as the hint above the page does (`PaperHubTeamHint.svelte`).
 */
export const paperhubTeamTour: Tour = {
	id: 'paperhub.paperhubTeam',
	steps: [
		{
			title: () => m.tourPaperhubTeamIntroTitle(),
			body: () => m.tourPaperhubTeamIntroBody()
		},
		{
			anchor: 'paperhub.tabs',
			title: () => m.tourPaperhubTeamTabsTitle(),
			body: () => m.tourPaperhubTeamTabsBody(),
			side: 'bottom'
		},
		{
			anchor: 'paperhub.team.status',
			title: () => m.tourPaperhubTeamStatusTitle(),
			body: () => m.tourPaperhubTeamStatusBody(),
			side: 'bottom'
		},
		{
			anchor: 'paperhub.team.my-stats',
			title: () => m.tourPaperhubTeamMyStatsTitle(),
			body: () => m.tourPaperhubTeamMyStatsBody(),
			side: 'bottom'
		},
		{
			anchor: 'paperhub.team.controls',
			title: () => m.tourPaperhubTeamControlsTitle(),
			body: () => m.tourPaperhubTeamControlsBody(),
			side: 'bottom'
		},
		{
			anchor: 'paperhub.team.reviewed-by-me',
			title: () => m.tourPaperhubTeamReviewedByMeTitle(),
			body: () => m.tourPaperhubTeamReviewedByMeBody(),
			side: 'bottom'
		},
		{
			anchor: 'paperhub.team.sections',
			title: () => m.tourPaperhubTeamSectionsTitle(),
			body: () => m.tourPaperhubTeamSectionsBody(),
			side: 'bottom'
		},
		{
			anchor: 'paperhub.team.papers',
			title: () => m.tourPaperhubTeamPapersTitle(),
			body: () => m.tourPaperhubTeamPapersBody(),
			side: 'top'
		},
		{
			anchor: 'paperhub.team.help-status',
			title: () => m.tourPaperhubTeamHelpStatusTitle(),
			body: () => m.tourPaperhubTeamHelpStatusBody(),
			side: 'right'
		},
		{
			anchor: 'paperhub.team.table',
			title: () => m.tourPaperhubTeamTableTitle(),
			body: () => m.tourPaperhubTeamTableBody(),
			side: 'top'
		},
		{
			// No anchor: the settings live in the profile, and the hint pointing there may be closed
			title: () => m.tourPaperhubTeamNotificationsTitle(),
			body: () => m.tourPaperhubTeamNotificationsBody()
		}
	]
};
