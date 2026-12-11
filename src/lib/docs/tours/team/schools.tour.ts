import type { Tour } from '@deutschemodelunitednations/docs-kit';
import { m } from '#lib/paraglide/messages';

/**
 * The schools table, where duplicate schools are merged too. Grid anchors live in the DataGrid
 * (`grid.*`). The suggestions step is skipped while no suggestion is open.
 */
export const schoolsTour: Tour = {
	id: 'team.schools',
	steps: [
		{
			title: () => m.tourTeamSchoolsIntroTitle(),
			body: () => m.tourTeamSchoolsIntroBody()
		},
		{
			anchor: 'team.schools.suggestions',
			title: () => m.tourTeamSchoolsSuggestionsTitle(),
			body: () => m.tourTeamSchoolsSuggestionsBody(),
			side: 'bottom'
		},
		{
			anchor: 'grid.toolbar',
			title: () => m.tourTeamSchoolsToolbarTitle(),
			body: () => m.tourTeamSchoolsToolbarBody(),
			side: 'bottom'
		},
		{
			anchor: 'grid.views',
			title: () => m.tourTeamSchoolsViewsTitle(),
			body: () => m.tourTeamSchoolsViewsBody(),
			side: 'bottom'
		},
		{
			anchor: 'grid.table',
			title: () => m.tourTeamSchoolsTableTitle(),
			body: () => m.tourTeamSchoolsTableBody(),
			side: 'top'
		},
		{
			anchor: 'grid.table',
			title: () => m.tourTeamSchoolsMergeTitle(),
			body: () => m.tourTeamSchoolsMergeBody(),
			side: 'top'
		}
	]
};
