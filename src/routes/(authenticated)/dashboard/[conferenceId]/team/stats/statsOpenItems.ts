import { m } from '#lib/paraglide/messages';
import type { StatsTopicId } from './statsTopics';

/** The counts the overview's "open right now" strip is made of */
export interface StatsOpenCounts {
	/** Papers nobody has given feedback on yet */
	papersWithoutFeedback: number;
	/** Team chats whose last message is the participant's */
	chatsWaitingForTeam: number;
	/** People expected to do both who have done neither post nor payment */
	neitherPostNorPayment: number;
	/** Waiting list entries without a seat */
	waitingListUnassigned: number;
}

export interface StatsOpenItem {
	key: keyof StatsOpenCounts;
	count: number;
	label: string;
	icon: string;
	/** The topic and chapter that explain it */
	topic: StatsTopicId;
	chapter: string;
}

const ITEMS: readonly Omit<StatsOpenItem, 'count' | 'label'>[] = [
	{ key: 'papersWithoutFeedback', icon: 'ph-file-text', topic: 'papers', chapter: 'progress' },
	{ key: 'chatsWaitingForTeam', icon: 'ph-chats-circle', topic: 'messages', chapter: 'answers' },
	{
		key: 'neitherPostNorPayment',
		icon: 'ph-clipboard-text',
		topic: 'organisation',
		chapter: 'completion'
	},
	{
		key: 'waitingListUnassigned',
		icon: 'ph-clock-user',
		topic: 'registration',
		chapter: 'waitingList'
	}
];

const LABELS: Record<keyof StatsOpenCounts, (count: number) => string> = {
	papersWithoutFeedback: (count) => m.statsOpenPapers({ count }),
	chatsWaitingForTeam: (count) => m.statsOpenMessages({ count }),
	neitherPostNorPayment: (count) => m.statsOpenCompletion({ count }),
	waitingListUnassigned: (count) => m.statsOpenWaitingList({ count })
};

/**
 * What waits for someone on the team, in a fixed order, each leading to the chapter about it.
 * Counts of 0 are left out, so an empty list means nothing is open.
 */
export function statsOpenItems(counts: StatsOpenCounts): StatsOpenItem[] {
	return ITEMS.filter(({ key }) => counts[key] > 0).map((item) => ({
		...item,
		count: counts[item.key],
		label: LABELS[item.key](counts[item.key])
	}));
}
