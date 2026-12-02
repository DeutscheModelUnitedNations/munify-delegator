import type { PapertypeEnum } from '#lib/api/rumbleClient/client';
import { m } from '#lib/paraglide/messages';

interface Option<V extends string = string> {
	value: V;
	label: string;
}

/** The paper types this form writes: working papers have their own (`newResolution`). */
export type EditorPaperType = Exclude<PapertypeEnum, 'WORKING_PAPER'>;

const EDITOR_TYPE_LABELS: Record<EditorPaperType, () => string> = {
	INTRODUCTION_PAPER: m.paperTypeIntroductionPaper,
	POSITION_PAPER: m.paperTypePositionPaper
};

/** Of the types the conference lets the delegate start (`fetchWritablePaperTypes`), those this form writes. */
export function editorPaperTypes(writable: readonly PapertypeEnum[]): EditorPaperType[] {
	return writable.filter((type): type is EditorPaperType => type !== 'WORKING_PAPER');
}

/** The type choices of the form, in the order they are offered. */
export function paperTypeOptions(types: readonly EditorPaperType[]): Option<EditorPaperType>[] {
	return types.map((type) => ({ value: type, label: EDITOR_TYPE_LABELS[type]() }));
}

/**
 * The agenda items a new paper can be about. Non-state actors sit in no committee, so they pick
 * from the whole conference; an introduction paper spans committees; everyone else picks from
 * their own committee.
 */
export function agendaItemOptions({
	isNSA,
	type,
	conferenceAgendaItems,
	committeeAgendaItems
}: {
	isNSA: boolean;
	type: PapertypeEnum;
	conferenceAgendaItems: { id: string; title: string; committee: { abbreviation: string } }[];
	committeeAgendaItems: { id: string; title: string }[] | undefined;
}): Option[] {
	if (isNSA) {
		return conferenceAgendaItems
			.map((item) => ({
				value: item.id,
				label: `${item.committee.abbreviation}: ${item.title}`
			}))
			.sort((a, b) => a.label.localeCompare(b.label));
	}
	if (type === 'INTRODUCTION_PAPER') {
		return [{ value: 'INTRODUCTION_PAPER', label: m.paperAcrossCommittees() }];
	}
	return (committeeAgendaItems ?? []).map((item) => ({ value: item.id, label: item.title }));
}

/** Introduction papers span committees, so they are saved without an agenda item. */
export function newPaperAgendaItemId({
	type,
	agendaItemId
}: {
	type: PapertypeEnum;
	agendaItemId: string | undefined;
}) {
	return type === 'INTRODUCTION_PAPER' ? undefined : agendaItemId;
}

/** Why a new paper cannot be saved yet, or null if it can. */
export function newPaperSaveError({
	type,
	agendaItemId,
	content
}: {
	type: PapertypeEnum;
	agendaItemId: string | undefined;
	content: unknown;
}): string | null {
	if (!agendaItemId && type !== 'INTRODUCTION_PAPER') return m.paperAgendaItemRequired();
	if (content === undefined) return m.paperContentRequired();
	return null;
}
