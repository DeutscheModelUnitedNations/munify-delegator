/**
 * The fixed steps of the participant's documents flow (`docs/architecture/documents.md`, "Steps"):
 * each is a row of the conference's document list (`conference_document.step`), never removed.
 * The locked ones are the app's alone; the guardian sheet takes a title and an intro text the team
 * writes, its own part (naming guardians, the sheet) stays the app's. They sit between the documents in one order,
 * within the limits `stepOrderIssue` names.
 */

export const DOCUMENT_STEPS = [
	'INFO',
	'DETAILS',
	'AGE',
	'GUARDIAN_SHEET',
	'GUARDIAN_POST',
	'DONE'
] as const;
export type DocumentStepKind = (typeof DOCUMENT_STEPS)[number];

/** The rows a new conference gets, in order: titles as the flow named them before. */
export const STEP_DEFAULTS: readonly {
	step: DocumentStepKind;
	title: string;
	sortOrder: number;
}[] = [
	{ step: 'INFO', title: 'Worum es geht', sortOrder: -3 },
	{ step: 'DETAILS', title: 'Deine Angaben', sortOrder: -2 },
	{ step: 'AGE', title: 'Volljährigkeit', sortOrder: -1 },
	{ step: 'GUARDIAN_SHEET', title: 'Erziehungsberechtigte', sortOrder: 10_000 },
	{ step: 'GUARDIAN_POST', title: 'Dokument abschicken', sortOrder: 10_001 },
	{ step: 'DONE', title: 'Alles unterschrieben', sortOrder: 10_002 }
];

/** The steps that open the list, in this order, never moved: everything after reads them. */
export const LOCKED_START = [
	'INFO',
	'DETAILS',
	'AGE'
] as const satisfies readonly DocumentStepKind[];
/** The steps that close the list, in this order, never moved. */
export const LOCKED_END = ['GUARDIAN_POST', 'DONE'] as const satisfies readonly DocumentStepKind[];
const LOCKED: readonly DocumentStepKind[] = [...LOCKED_START, ...LOCKED_END];
export const isLockedStep = (step: DocumentStepKind | null | undefined) =>
	LOCKED.some((locked) => locked === step);

/** A row of the document list as the order rules read it. */
export type OrderEntry = {
	id: string;
	step: DocumentStepKind | null;
	kind: 'SIGNED' | 'REFERENCE';
	needsGuardianSignature: boolean;
};

export type StepOrderIssue = 'lockedNotFirst' | 'lockedNotLast' | 'sheetBeforeGuardianDocument';

const isSigned = (entry: OrderEntry) => entry.step === null && entry.kind === 'SIGNED';
const needsGuardians = (entry: OrderEntry) => isSigned(entry) && entry.needsGuardianSignature;

/**
 * What is wrong with an order of the list, first found; nothing when the flow can follow it. What
 * follows, the details and the age open the list (every document prints the details, the age
 * decides what is asked), sending the guardian sheet and "all signed" close it, and the sheet comes
 * after every document the guardians agree to.
 */
export function stepOrderIssue(entries: readonly OrderEntry[]): StepOrderIssue | undefined {
	const at = (step: DocumentStepKind) => entries.findIndex((entry) => entry.step === step);
	const start = LOCKED_START.filter((step) => at(step) !== -1);
	if (start.some((step, index) => at(step) !== index)) return 'lockedNotFirst';
	const end = LOCKED_END.filter((step) => at(step) !== -1);
	const endFrom = entries.length - end.length;
	if (end.some((step, index) => at(step) !== endFrom + index)) return 'lockedNotLast';
	if (at('GUARDIAN_SHEET') !== -1 && at('GUARDIAN_SHEET') < entries.findLastIndex(needsGuardians))
		return 'sheetBeforeGuardianDocument';
	return undefined;
}

/** One place of the participant's flow: a fixed step, or a document they sign. */
export type FlowItem = { step: DocumentStepKind } | { documentId: string };

/**
 * The order the participant's flow goes through: the list's, with steps missing from it (a
 * conference from before them) at their usual places, and a list that broke the limits since (a
 * document asking guardians moved below the sheet) put right the least it takes. `entries` are the
 * steps and the signed documents the person signs, in the list's order.
 */
export function flowOrder(entries: readonly OrderEntry[]): FlowItem[] {
	const present = new Set(entries.map((entry) => entry.step));
	const missing = (place: 'start' | 'end') =>
		STEP_DEFAULTS.filter(
			(step) => !present.has(step.step) && step.sortOrder < 0 === (place === 'start')
		).map((step): OrderEntry => ({
			id: step.step,
			step: step.step,
			kind: 'REFERENCE',
			needsGuardianSignature: false
		}));
	let list: OrderEntry[] = [
		...missing('start'),
		...entries.filter((entry) => entry.step !== null || entry.kind === 'SIGNED'),
		...missing('end')
	];
	const moved = ({ step, to }: { step: DocumentStepKind; to: (rest: OrderEntry[]) => number }) => {
		const entry = list.find((candidate) => candidate.step === step);
		if (!entry) return;
		const rest = list.filter((candidate) => candidate !== entry);
		const at = to(rest);
		list = [...rest.slice(0, at), entry, ...rest.slice(at)];
	};
	const index = (step: DocumentStepKind) => list.findIndex((entry) => entry.step === step);
	LOCKED_START.forEach((step, at) => moved({ step, to: () => at }));
	if (index('GUARDIAN_SHEET') < list.findLastIndex(needsGuardians))
		moved({ step: 'GUARDIAN_SHEET', to: (rest) => rest.findLastIndex(needsGuardians) + 1 });
	for (const step of LOCKED_END) moved({ step, to: (rest) => rest.length });
	return list.map((entry) => (entry.step ? { step: entry.step } : { documentId: entry.id }));
}
