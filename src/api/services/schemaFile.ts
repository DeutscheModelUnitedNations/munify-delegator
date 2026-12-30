import { readFile, writeFile } from 'node:fs/promises';
import { buildSchema, lexicographicSortSchema, printSchema } from 'graphql';

/**
 * Writes the API's schema as SDL, sorted so the file only changes when the schema does, and only
 * when it did: the dev server would otherwise see its own write and reload.
 */
export async function writeSchemaFile({ sdl, path }: { sdl: string; path: string }) {
	const sorted = printSchema(lexicographicSortSchema(buildSchema(sdl))) + '\n';
	const current = await readFile(path, 'utf8').catch(() => undefined);
	if (current !== sorted) await writeFile(path, sorted);
}
