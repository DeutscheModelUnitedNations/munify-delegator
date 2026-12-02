import { client } from '#lib/api/rumbleClient/client';
import { writablePaperTypes } from '#lib/helpers/paperTypes';

/**
 * The paper types the conference lets a delegate of a non-state actor (`isNSA`) or a nation start,
 * in display order (`#lib/helpers/paperTypes`). The API refuses the others the same way.
 */
export async function fetchWritablePaperTypes({
	conferenceId,
	isNSA
}: {
	conferenceId: string;
	isNSA: boolean;
}) {
	const conference = await client.liveQuery.conference({
		__args: { id: conferenceId },
		nsaIntroductionPapers: true,
		nsaPositionPapers: true,
		nsaWorkingPapers: true,
		nationPositionPapers: true,
		nationWorkingPapers: true
	});
	return writablePaperTypes({
		settings: {
			nsaIntroductionPapers: conference.nsaIntroductionPapers,
			nsaPositionPapers: conference.nsaPositionPapers,
			nsaWorkingPapers: conference.nsaWorkingPapers,
			nationPositionPapers: conference.nationPositionPapers,
			nationWorkingPapers: conference.nationWorkingPapers
		},
		isNSA
	});
}
