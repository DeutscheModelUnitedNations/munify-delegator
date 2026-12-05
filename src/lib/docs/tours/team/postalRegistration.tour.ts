import type { Tour } from '@deutschemodelunitednations/docs-kit';
import { m } from '#lib/paraglide/messages';

/**
 * Taking in the scanned post: what the page is for, then its two tabs (pages by camera, files). A
 * person's papers are checked on their user card.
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
		}
	]
};
