import {
	Kind,
	type DocumentNode,
	type FragmentDefinitionNode,
	type SelectionSetNode
} from 'graphql';
import type { Plugin } from 'graphql-yoga';
import { m } from '#lib/paraglide/messages';
import { apiError } from '#api/services/errors';

/**
 * The root fields a device in kiosk mode may ask for: what the documents flow reads and writes for
 * the person it was handed to, and the kiosk session's own. Nothing else of their account (chats,
 * papers, their profile) and nothing of the team: a device lent to somebody at the registration
 * desk is for their documents only. Resetting the documents, downloading and posting the guardian
 * sheet are left out on purpose: the team prints the sheet (`docs/architecture/documents.md`,
 * "Kiosk mode").
 */
const KIOSK_ROOT_FIELDS: ReadonlySet<string> = new Set([
	'__typename',
	// the kiosk session itself
	'kioskDevice',
	'kioskSession',
	'kioskHeartbeat',
	'finishKioskSession',
	// what the flow reads
	'myDocumentSituation',
	'conferenceDocuments',
	'conferenceParticipants',
	'conference',
	'user',
	'impersonationStatus',
	// what the flow writes
	'updatePostalProgress',
	'saveDocumentProgress',
	'signDocument',
	'issueGuardianSheet'
]);

/** The root fields an operation selects, through fragments at the root. */
export function rootFieldsOf({
	document,
	operationName
}: {
	document: DocumentNode;
	operationName?: string | null;
}): string[] {
	const fragments = new Map<string, FragmentDefinitionNode>();
	for (const definition of document.definitions)
		if (definition.kind === Kind.FRAGMENT_DEFINITION)
			fragments.set(definition.name.value, definition);
	const operations = document.definitions.filter(
		(definition) =>
			definition.kind === Kind.OPERATION_DEFINITION &&
			(!operationName || definition.name?.value === operationName)
	);
	const fields: string[] = [];
	const seen = new Set<string>();
	const collect = (selectionSet: SelectionSetNode) => {
		for (const selection of selectionSet.selections) {
			if (selection.kind === Kind.FIELD) fields.push(selection.name.value);
			else if (selection.kind === Kind.INLINE_FRAGMENT) collect(selection.selectionSet);
			else if (!seen.has(selection.name.value)) {
				seen.add(selection.name.value);
				const fragment = fragments.get(selection.name.value);
				if (fragment) collect(fragment.selectionSet);
			}
		}
	};
	for (const operation of operations)
		if (operation.kind === Kind.OPERATION_DEFINITION) collect(operation.selectionSet);
	return fields;
}

/** The fields of `fields` a kiosk device may not ask for. */
export function fieldsRefusedInKiosk(fields: readonly string[]) {
	return fields.filter((field) => !KIOSK_ROOT_FIELDS.has(field));
}

function refusal(fields: string[]) {
	return apiError({ code: 'FORBIDDEN', message: m.kioskFieldRefused(), extensions: { fields } });
}

/** Whether a context is a kiosk device's (`#api/context`). */
function isKioskContext(context: unknown) {
	return typeof context === 'object' && context !== null && 'kiosk' in context && !!context.kiosk;
}

/** The error refusing an operation of a kiosk device, if it asks for anything it may not. */
function kioskRefusalOf(args: {
	contextValue: unknown;
	document: DocumentNode;
	operationName?: string | null;
}) {
	if (!isKioskContext(args.contextValue)) return undefined;
	const refused = fieldsRefusedInKiosk(rootFieldsOf(args));
	return refused.length > 0 ? refusal(refused) : undefined;
}

/**
 * Refuses every operation of a kiosk device that asks for a root field outside
 * `KIOSK_ROOT_FIELDS`, before anything runs. Queries, mutations and subscriptions (live queries)
 * alike, on `/api/graphql` and in SSR (both run through yoga's envelop).
 */
export const kioskFieldGuard: Plugin = {
	onExecute: ({ args, setResultAndStopExecution }) => {
		const error = kioskRefusalOf(args);
		if (error) setResultAndStopExecution({ errors: [error] });
	},
	onSubscribe: ({ args, setResultAndStopExecution }) => {
		const error = kioskRefusalOf(args);
		if (error) setResultAndStopExecution({ errors: [error] });
	}
};
