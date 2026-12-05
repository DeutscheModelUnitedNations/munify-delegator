import { z } from 'zod';

/** What a person takes part as, for a document's audience and its conditions. */
export const PARTICIPATION_KINDS = ['DELEGATE', 'SINGLE', 'SUPERVISOR'] as const;
export type ParticipationKind = (typeof PARTICIPATION_KINDS)[number];

/** A value a field can hold once answered. */
export type AnswerValue = boolean | number | string | string[];
export type Answers = Readonly<Record<string, AnswerValue | undefined>>;

/** What is known of the person before they answer anything. */
export type DocumentFacts = {
	/** Under 18 on the conference's first day. */
	minor: boolean;
	participation: ParticipationKind;
};

export type Condition =
	| { all: Condition[] }
	| { any: Condition[] }
	| { not: Condition }
	| { minor: boolean }
	| { participation: ParticipationKind[] }
	| { field: string; equals: boolean | number | string }
	| { field: string; includes: string }
	| { field: string; filled: boolean };

const MAX_CONDITION_DEPTH = 6;

export const conditionSchema: z.ZodType<Condition> = z.lazy(() =>
	z.union([
		z.strictObject({ all: z.array(conditionSchema).min(1) }),
		z.strictObject({ any: z.array(conditionSchema).min(1) }),
		z.strictObject({ not: conditionSchema }),
		z.strictObject({ minor: z.boolean() }),
		z.strictObject({ participation: z.array(z.enum(PARTICIPATION_KINDS)).min(1) }),
		z.strictObject({
			field: z.string().min(1),
			equals: z.union([z.boolean(), z.number(), z.string()])
		}),
		z.strictObject({ field: z.string().min(1), includes: z.string().min(1) }),
		z.strictObject({ field: z.string().min(1), filled: z.boolean() })
	])
);

/** The children of a combining condition. */
function childrenOf(condition: Condition): Condition[] {
	if ('all' in condition) return condition.all;
	if ('any' in condition) return condition.any;
	if ('not' in condition) return [condition.not];
	return [];
}

function conditionDepth(condition: Condition): number {
	return 1 + Math.max(0, ...childrenOf(condition).map(conditionDepth));
}

export const isConditionTooDeep = (condition: Condition) =>
	conditionDepth(condition) > MAX_CONDITION_DEPTH;

/** The fields a condition reads. */
export function fieldsReadBy(condition: Condition): string[] {
	if ('field' in condition) return [condition.field];
	return childrenOf(condition).flatMap(fieldsReadBy);
}

/** Whether an answer counts as given: a ticked box, a non-empty text or choice, any number. */
export function isFilled(value: AnswerValue | undefined) {
	if (value === undefined || value === false) return false;
	if (typeof value === 'string') return value.trim() !== '';
	if (Array.isArray(value)) return value.length > 0;
	return true;
}

/**
 * Whether the condition holds. The browser runs it to decide what shows, the server to decide
 * what is required when signing, so both see the same document. No condition always holds.
 */
export function evaluate({
	condition,
	facts,
	answers
}: {
	condition: Condition | undefined;
	facts: DocumentFacts;
	answers: Answers;
}): boolean {
	if (!condition) return true;
	const holds = (child: Condition) => evaluate({ condition: child, facts, answers });
	if ('all' in condition) return condition.all.every(holds);
	if ('any' in condition) return condition.any.some(holds);
	if ('not' in condition) return !holds(condition.not);
	if ('minor' in condition) return facts.minor === condition.minor;
	if ('participation' in condition) return condition.participation.includes(facts.participation);
	const value = answers[condition.field];
	if ('filled' in condition) return isFilled(value) === condition.filled;
	if ('includes' in condition)
		return Array.isArray(value) ? value.includes(condition.includes) : value === condition.includes;
	return value === condition.equals;
}

/** The combinations of facts a document's condition can be asked about. */
export const FACT_COMBINATIONS: readonly DocumentFacts[] = PARTICIPATION_KINDS.flatMap(
	(participation) => [true, false].map((minor) => ({ participation, minor }))
);

/**
 * A document's own condition: whether it is asked of a person at all, decided before they answer
 * anything, so it reads facts only (the fields are inside documents).
 */
export const documentConditionSchema = conditionSchema
	.refine((condition) => fieldsReadBy(condition).length === 0, { error: 'conditionReadsField' })
	.refine((condition) => !isConditionTooDeep(condition), { error: 'conditionTooDeep' });

/**
 * The fact combinations, as `participation:minor` keys, a document's condition holds for: stored
 * beside the condition so SQL decides whom a document asks without reading the condition.
 */
export const factKeysOf = (condition: Condition | undefined | null) =>
	FACT_COMBINATIONS.filter((facts) =>
		evaluate({ condition: condition ?? undefined, facts, answers: {} })
	).map(factKey);

export const factKey = ({ participation, minor }: DocumentFacts) => `${participation}:${minor}`;
