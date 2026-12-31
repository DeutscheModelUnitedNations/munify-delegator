import {
	buildSchema,
	print,
	validate,
	type DocumentNode,
	type OperationDefinitionNode
} from 'graphql';
import type { RequestEvent } from '@sveltejs/kit';
import { r } from '#api/handlers/register';
import { apiContext } from '#api/rumble';
import { redactResult, type ResultValue } from './redact';
import { dataOfResult } from './toolResults';

/**
 * Runs GraphQL for an AI assistant, in-process like the SSR remote function
 * (`#api/graphql.remote`): the context carries the caller's abilities (narrowed to the conference of
 * the tool call by `locals.mcp`), and rumble's limits and the database rule errors apply as on
 * `/api/graphql`.
 */

/** The schema, for building and checking documents; rumble itself runs them. */
export const executableSchema = buildSchema(r.sdl());

/** Validates a document against the schema; the problems, or none. */
export function validationProblems(document: DocumentNode) {
	return validate(executableSchema, document).map((error) => error.message);
}

/**
 * Executes a validated operation with the caller's abilities and answers its data unredacted, or
 * throws `McpRefusal` with what failed. Only for code that redacts or aggregates before anything
 * reaches the assistant; tools answer through `runRedacted`.
 */
export async function runUnredacted({
	event,
	document,
	variables
}: {
	event: RequestEvent;
	document: DocumentNode;
	variables: Record<string, unknown>;
}): Promise<{ [key: string]: ResultValue }> {
	return dataOfResult(await r.execute({ query: print(document), variables }, apiContext(event)));
}

/** Executes a validated operation with the caller's abilities and answers its redacted data. */
export async function runRedacted({
	event,
	document,
	operation,
	variables
}: {
	event: RequestEvent;
	document: DocumentNode;
	operation: OperationDefinitionNode;
	variables: Record<string, unknown>;
}) {
	const data = await runUnredacted({ event, document, variables });
	return redactResult({ schema: executableSchema, document, operation, data });
}
