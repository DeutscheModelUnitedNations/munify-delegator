import type { Tour, TourStep } from '@deutschemodelunitednations/docs-kit';
import { m } from '#lib/paraglide/messages';

/**
 * The statistics' topic pages: the chapters, what the page has of its own, then the filter that
 * applies to every page. The widgets carry the anchors of their own steps (`team.stats.*`).
 */
const topicTour = ({ topic, steps = [] }: { topic: string; steps?: TourStep[] }): Tour => ({
	id: `team.stats.${topic}`,
	steps: [
		{
			anchor: 'team.stats.chapters',
			title: () => m.tourTeamStatsChaptersTitle(),
			body: () => m.tourTeamStatsChaptersBody(),
			side: 'right'
		},
		...steps,
		{
			anchor: 'team.stats.filter',
			title: () => m.tourTeamStatsFilterTitle(),
			body: () => m.tourTeamStatsFilterBody(),
			side: 'bottom'
		}
	]
});

export const statsRegistrationTour = topicTour({
	topic: 'registration',
	steps: [
		{
			anchor: 'team.stats.seats',
			title: () => m.tourTeamStatsSeatsTitle(),
			body: () => m.tourTeamStatsSeatsBody(),
			side: 'bottom'
		},
		{
			anchor: 'team.stats.totals',
			title: () => m.tourTeamStatsTotalsTitle(),
			body: () => m.tourTeamStatsTotalsBody(),
			side: 'bottom'
		}
	]
});

export const statsRolesTour = topicTour({
	topic: 'roles',
	steps: [
		{
			anchor: 'team.stats.rolePopularity',
			title: () => m.tourTeamStatsRolePopularityTitle(),
			body: () => m.tourTeamStatsRolePopularityBody(),
			side: 'top'
		}
	]
});

export const statsParticipantsTour = topicTour({ topic: 'participants' });

export const statsOrganisationTour = topicTour({
	topic: 'organisation',
	steps: [
		{
			anchor: 'team.stats.postal-shipments',
			title: () => m.tourTeamStatsShipmentsTitle(),
			body: () => m.tourTeamStatsShipmentsBody(),
			side: 'top'
		}
	]
});

export const statsPapersTour = topicTour({ topic: 'papers' });

export const statsMessagesTour = topicTour({ topic: 'messages' });
