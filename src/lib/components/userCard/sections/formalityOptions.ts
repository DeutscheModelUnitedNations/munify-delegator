import type { AdministrativestatusEnum } from '#lib/api/rumbleClient/client';
import { m } from '#lib/paraglide/messages';
import type { FormalityKey } from '../formalities';
import type { StatusOption } from '../ui/StateMenu.svelte';

/** What each formality is called and its icon. Functions, so the labels follow the locale. */
export const FORMALITY_META: Record<FormalityKey, { icon: string; title: () => string }> = {
	paymentStatus: { icon: 'money', title: () => m.payment() },
	documents: { icon: 'signature', title: () => m.userCardDocuments() }
};

export const administrativeOptions = (): StatusOption<AdministrativestatusEnum>[] => [
	{ value: 'PENDING', label: m.statusPending(), icon: 'hourglass-medium', tone: 'warning' },
	{ value: 'PROBLEM', label: m.statusProblem(), icon: 'warning', tone: 'error' },
	{
		value: 'NEEDS_HUMAN_REVIEW',
		label: m.statusNeedsHumanReview(),
		icon: 'magnifying-glass',
		tone: 'warning'
	},
	{ value: 'DONE', label: m.statusDone(), icon: 'check-circle', tone: 'success' }
];
