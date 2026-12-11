import { describe, expect, it } from 'vitest';
import { statsOpenItems } from './statsOpenItems';
import { STATS_TOPICS } from './statsTopics';

const none = {
	papersWithoutFeedback: 0,
	chatsWaitingForTeam: 0,
	neitherPostNorPayment: 0,
	waitingListUnassigned: 0
};

describe('statsOpenItems', () => {
	it('lists nothing when nothing is open', () => {
		expect(statsOpenItems(none)).toEqual([]);
	});

	it('lists only what is open, in a fixed order', () => {
		const items = statsOpenItems({
			...none,
			waitingListUnassigned: 3,
			papersWithoutFeedback: 7
		});
		expect(items.map((item) => [item.key, item.count])).toEqual([
			['papersWithoutFeedback', 7],
			['waitingListUnassigned', 3]
		]);
	});

	it('names the count in its label', () => {
		const [item] = statsOpenItems({ ...none, chatsWaitingForTeam: 12 });
		expect(item.label).toContain('12');
	});

	it('leads every item to a chapter its topic has', () => {
		const items = statsOpenItems({
			papersWithoutFeedback: 1,
			chatsWaitingForTeam: 1,
			neitherPostNorPayment: 1,
			waitingListUnassigned: 1
		});
		expect(items).toHaveLength(4);
		for (const item of items) {
			const topic = STATS_TOPICS.find((entry) => entry.id === item.topic);
			expect(topic?.chapters.map((chapter) => chapter.id)).toContain(item.chapter);
		}
	});
});
