import type { Tour } from '@deutschemodelunitednations/docs-kit';
import { m } from '#lib/paraglide/messages';

/** What AI assistants did in the conference, and switching them on for it. */
export const aiLogTour: Tour = {
	id: 'team.aiLog',
	steps: [
		{
			title: () => m.tourTeamAiLogIntroTitle(),
			body: () => m.tourTeamAiLogIntroBody()
		},
		{
			anchor: 'team.aiLog.connect',
			title: () => m.tourTeamAiLogConnectTitle(),
			body: () => m.tourTeamAiLogConnectBody(),
			side: 'bottom'
		},
		{
			anchor: 'team.aiLog.switch',
			title: () => m.tourTeamAiLogSwitchTitle(),
			body: () => m.tourTeamAiLogSwitchBody(),
			side: 'bottom'
		},
		{
			anchor: 'team.aiLog.log',
			title: () => m.tourTeamAiLogLogTitle(),
			body: () => m.tourTeamAiLogLogBody(),
			side: 'top'
		}
	]
};
