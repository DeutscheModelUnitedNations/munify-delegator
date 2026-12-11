import type { Tour } from '@deutschemodelunitednations/docs-kit';
import { m } from '#lib/paraglide/messages';

/** The statistics' overview. The topic tabs and the filter bar belong to every statistics page. */
export const statsTour: Tour = {
	id: 'team.stats',
	steps: [
		{
			title: () => m.tourTeamStatsIntroTitle(),
			body: () => m.tourTeamStatsIntroBody()
		},
		{
			anchor: 'team.stats.topics',
			title: () => m.tourTeamStatsTopicsTitle(),
			body: () => m.tourTeamStatsTopicsBody(),
			side: 'bottom'
		},
		{
			anchor: 'team.stats.filter',
			title: () => m.tourTeamStatsFilterTitle(),
			body: () => m.tourTeamStatsFilterBody(),
			side: 'bottom'
		},
		{
			anchor: 'team.stats.history',
			title: () => m.tourTeamStatsHistoryTitle(),
			body: () => m.tourTeamStatsHistoryBody(),
			side: 'bottom'
		},
		{
			anchor: 'team.stats.open',
			title: () => m.tourTeamStatsOpenTitle(),
			body: () => m.tourTeamStatsOpenBody(),
			side: 'bottom'
		},
		{
			anchor: 'team.stats.cards',
			title: () => m.tourTeamStatsCardsTitle(),
			body: () => m.tourTeamStatsCardsBody(),
			side: 'top'
		}
	]
};
