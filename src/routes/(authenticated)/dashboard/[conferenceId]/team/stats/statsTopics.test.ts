import { describe, expect, it } from 'vitest';
import { chapterAnchor, STATS_TOPICS } from './statsTopics';

describe('statsTopics', () => {
	it('names every topic and every chapter of a topic once', () => {
		const topics = STATS_TOPICS.map((topic) => topic.id);
		expect(new Set(topics).size).toBe(topics.length);
		for (const topic of STATS_TOPICS) {
			const anchors = topic.chapters.map((chapter) => chapterAnchor(chapter.id));
			expect(new Set(anchors).size).toBe(anchors.length);
		}
	});

	it('turns a chapter id into a kebab-case anchor', () => {
		expect(chapterAnchor('waitingList')).toBe('waiting-list');
		expect(chapterAnchor('timeline')).toBe('timeline');
	});

});
