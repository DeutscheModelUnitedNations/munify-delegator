import type { Tour } from '@deutschemodelunitednations/docs-kit';
import { m } from '#lib/paraglide/messages';

/**
 * Ticking off the letters of the postal registration: its three tabs, then the person tab. The scanner
 * anchors live in `BarcodeScanner` (`scanner.*`).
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
			anchor: 'scanner.search',
			title: () => m.tourTeamPostalRegistrationSearchTitle(),
			body: () => m.tourTeamPostalRegistrationSearchBody(),
			side: 'bottom'
		},
		{
			anchor: 'scanner.camera',
			title: () => m.tourTeamPostalRegistrationCameraTitle(),
			body: () => m.tourTeamPostalRegistrationCameraBody(),
			side: 'right'
		},
		{
			title: () => m.tourTeamPostalRegistrationCardTitle(),
			body: () => m.tourTeamPostalRegistrationCardBody()
		}
	]
};
