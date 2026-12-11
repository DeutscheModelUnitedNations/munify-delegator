import { toast } from 'svelte-sonner';
import { client } from '#lib/api/rumbleClient/client';
import { m } from '#lib/paraglide/messages';

/**
 * The school the others of a selection are merged into: the one most people named across all
 * conferences, so the fewest people move. Undefined for an empty selection.
 */
export function mergeTargetOf<S extends { id: string; participantsOverall: number }>(
	schools: readonly S[]
): S | undefined {
	return schools.toSorted((a, b) => b.participantsOverall - a.participantsOverall)[0];
}

/**
 * Folds `sourceIds` into `targetId` everywhere the schools are named and names the result `name`
 * if given. Without other schools it just renames the target. Resolves to whether it worked; a
 * failure is toasted by the client's global mutation toast.
 */
export async function mergeSchools({
	targetId,
	sourceIds,
	name
}: {
	targetId: string;
	sourceIds: readonly string[];
	name?: string;
}) {
	const sources = sourceIds.filter((id) => id !== targetId);
	try {
		if (sources.length > 0) {
			await client.mutate.mergeSchools({
				__args: { targetId, sourceIds: sources, name },
				id: true
			});
		} else if (name) {
			await client.mutate.updateSchool({ __args: { id: targetId, name }, id: true });
		}
	} catch {
		return false;
	}
	toast.success(m.schoolMergeSuccess({ count: sources.length + 1 }));
	return true;
}
