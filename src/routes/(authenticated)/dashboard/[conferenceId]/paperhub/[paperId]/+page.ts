import type { PageLoad } from './$types';
import { assertPaperFound } from './paperGuard';

export const load: PageLoad = async ({ params }) => {
	await assertPaperFound(params.paperId);
};
