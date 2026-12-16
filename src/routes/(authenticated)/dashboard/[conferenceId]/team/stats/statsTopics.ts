import { m } from '#lib/paraglide/messages';

/**
 * The statistics, grouped. The overview shows one card per topic, the tabs above every statistics
 * page link the topics, and each topic's page shows its chapters in this order: a question each,
 * answered by the widgets the page puts into it. A chapter's anchor (`#waiting-list`) links into
 * the page, from the overview's cards and from the manual.
 */
export interface StatsChapter {
	/** The prop a topic page passes the chapter's widgets as, and (kebab-case) its anchor */
	id: string;
	/** The question the chapter answers */
	title: () => string;
	/** What it shows, one line */
	description: () => string;
}

export interface StatsTopic {
	/** The folder of its page under `team/stats/` */
	id: string;
	title: () => string;
	/** Phosphor name, with the `ph-` prefix */
	icon: string;
	chapters: readonly StatsChapter[];
}

export const STATS_TOPICS = [
	{
		id: 'registration',
		title: () => m.statsTopicRegistration(),
		icon: 'ph-user-plus',
		chapters: [
			{
				id: 'applications',
				title: () => m.statsChapterApplications(),
				description: () => m.statsChapterApplicationsDescription()
			},
			{
				id: 'timeline',
				title: () => m.statsChapterTimeline(),
				description: () => m.statsChapterTimelineDescription()
			},
			{
				id: 'waitingList',
				title: () => m.statsChapterWaitingList(),
				description: () => m.statsChapterWaitingListDescription()
			}
		]
	},
	{
		id: 'roles',
		title: () => m.statsTopicRoles(),
		icon: 'ph-flag',
		chapters: [
			{
				id: 'wishes',
				title: () => m.statsChapterWishes(),
				description: () => m.statsChapterWishesDescription()
			},
			{
				id: 'popularity',
				title: () => m.statsChapterPopularity(),
				description: () => m.statsChapterPopularityDescription()
			},
			{
				id: 'assignment',
				title: () => m.statsChapterAssignment(),
				description: () => m.statsChapterAssignmentDescription()
			},
			{
				id: 'committees',
				title: () => m.statsChapterCommittees(),
				description: () => m.statsChapterCommitteesDescription()
			}
		]
	},
	{
		id: 'participants',
		title: () => m.statsTopicParticipants(),
		icon: 'ph-users-three',
		chapters: [
			{
				id: 'people',
				title: () => m.statsChapterPeople(),
				description: () => m.statsChapterPeopleDescription()
			},
			{
				id: 'origin',
				title: () => m.statsChapterOrigin(),
				description: () => m.statsChapterOriginDescription()
			},
			{
				id: 'schools',
				title: () => m.statsChapterSchools(),
				description: () => m.statsChapterSchoolsDescription()
			}
		]
	},
	{
		id: 'organisation',
		title: () => m.statsTopicOrganisation(),
		icon: 'ph-clipboard-text',
		chapters: [
			{
				id: 'completion',
				title: () => m.statsChapterCompletion(),
				description: () => m.statsChapterCompletionDescription()
			},
			{
				id: 'payments',
				title: () => m.statsChapterPayments(),
				description: () => m.statsChapterPaymentsDescription()
			},
			{
				id: 'post',
				title: () => m.statsChapterPost(),
				description: () => m.statsChapterPostDescription()
			},
			{
				id: 'diet',
				title: () => m.statsChapterDiet(),
				description: () => m.statsChapterDietDescription()
			}
		]
	},
	{
		id: 'papers',
		title: () => m.statsTopicPapers(),
		icon: 'ph-file-text',
		chapters: [
			{
				id: 'progress',
				title: () => m.statsChapterPaperProgress(),
				description: () => m.statsChapterPaperProgressDescription()
			},
			{
				id: 'committees',
				title: () => m.statsChapterPaperCommittees(),
				description: () => m.statsChapterPaperCommitteesDescription()
			},
			{
				id: 'reviewFeedback',
				title: () => m.statsChapterReviewFeedback(),
				description: () => m.statsChapterReviewFeedbackDescription()
			}
		]
	},
	{
		id: 'messages',
		title: () => m.statsTopicMessages(),
		icon: 'ph-chats-circle',
		chapters: [
			{
				id: 'volume',
				title: () => m.statsChapterMessageVolume(),
				description: () => m.statsChapterMessageVolumeDescription()
			},
			{
				id: 'timing',
				title: () => m.statsChapterMessageTiming(),
				description: () => m.statsChapterMessageTimingDescription()
			},
			{
				id: 'answers',
				title: () => m.statsChapterMessageAnswers(),
				description: () => m.statsChapterMessageAnswersDescription()
			},
			{
				id: 'network',
				title: () => m.statsChapterMessageNetwork(),
				description: () => m.statsChapterMessageNetworkDescription()
			}
		]
	}
] as const satisfies readonly StatsTopic[];

export type StatsTopicId = (typeof STATS_TOPICS)[number]['id'];

/** The chapter ids of one topic: the props its page passes the chapters' widgets as */
export type StatsChapterId<T extends StatsTopicId> = Extract<
	(typeof STATS_TOPICS)[number],
	{ id: T }
>['chapters'][number]['id'];

export function statsTopic(id: StatsTopicId): StatsTopic {
	const topic = STATS_TOPICS.find((entry) => entry.id === id);
	if (!topic) throw new Error(`Unknown statistics topic ${id}`);
	return topic;
}

/** A chapter's anchor on its page: `waitingList` → `waiting-list` */
export function chapterAnchor(chapterId: string): string {
	return chapterId.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}
