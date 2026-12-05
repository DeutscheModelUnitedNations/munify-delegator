import type { Tour } from '@deutschemodelunitednations/docs-kit';
import { m } from '#lib/paraglide/messages';

/** The application documents (`DocumentsManager`): list, editor, settings, preview and publish. */
export const documentsTour: Tour = {
	id: 'team.documents',
	steps: [
		{
			title: () => m.tourTeamDocumentsIntroTitle(),
			body: () => m.tourTeamDocumentsIntroBody()
		},
		{
			anchor: 'team.documents.list',
			title: () => m.tourTeamDocumentsListTitle(),
			body: () => m.tourTeamDocumentsListBody(),
			side: 'right'
		},
		{
			anchor: 'team.documents.add',
			title: () => m.tourTeamDocumentsAddTitle(),
			body: () => m.tourTeamDocumentsAddBody(),
			side: 'bottom'
		},
		{
			anchor: 'team.documents.toolbar',
			title: () => m.tourTeamDocumentsEditorTitle(),
			body: () => m.tourTeamDocumentsEditorBody(),
			side: 'bottom'
		},
		{
			anchor: 'team.documents.tabs',
			title: () => m.tourTeamDocumentsTabsTitle(),
			body: () => m.tourTeamDocumentsTabsBody(),
			side: 'bottom'
		},
		{
			anchor: 'team.documents.publish',
			title: () => m.tourTeamDocumentsPublishTitle(),
			body: () => m.tourTeamDocumentsPublishBody(),
			side: 'bottom'
		}
	]
};
