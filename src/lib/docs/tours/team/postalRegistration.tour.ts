import type { Tour } from '@deutschemodelunitednations/docs-kit';
import { m } from '#lib/paraglide/messages';

/**
 * The postal registration: what the page is for, its tabs (the application documents, and taking
 * in scans by camera or as files), then the documents tab's list, editor and publishing, whose
 * steps are skipped while another tab is open. A person's papers are checked on their user card.
 */
export const postalRegistrationTour: Tour = {
	id: 'team.postalRegistration',
	steps: [
		{
			title: () => m.tourTeamPostalRegistrationIntroTitle(),
			body: () => m.tourTeamPostalRegistrationIntroBody()
		},
		{
			anchor: 'team.postalRegistration.modes',
			title: () => m.tourTeamPostalRegistrationModesTitle(),
			body: () => m.tourTeamPostalRegistrationModesBody(),
			side: 'bottom'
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
