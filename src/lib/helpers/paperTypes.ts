/**
 * Which papers a delegate may start, set per conference and per kind of role their delegation
 * holds (`conference.nsa…Papers` / `conference.nation…Papers`). Shared by the paperhub, the new
 * paper form and `assertCanCreatePaper`. Papers already written keep working when their type is
 * switched off; only new ones are refused.
 */

export const PAPER_TYPES = ['INTRODUCTION_PAPER', 'POSITION_PAPER', 'WORKING_PAPER'] as const;
export type PaperType = (typeof PAPER_TYPES)[number];

/** The conference's switches, as the `conference` row holds them. */
export type PaperTypeSettings = {
	nsaIntroductionPapers: boolean;
	nsaPositionPapers: boolean;
	nsaWorkingPapers: boolean;
	nationPositionPapers: boolean;
	nationWorkingPapers: boolean;
};

/** The setting (conference column) behind each type a role kind may be allowed. */
export const PAPER_TYPE_SETTINGS = {
	nsa: {
		INTRODUCTION_PAPER: 'nsaIntroductionPapers',
		POSITION_PAPER: 'nsaPositionPapers',
		WORKING_PAPER: 'nsaWorkingPapers'
	},
	// Nations never introduce themselves: that is what non-state actors do.
	nation: {
		POSITION_PAPER: 'nationPositionPapers',
		WORKING_PAPER: 'nationWorkingPapers'
	}
} as const satisfies Record<'nsa' | 'nation', Partial<Record<PaperType, keyof PaperTypeSettings>>>;

/** The paper types delegates of a non-state actor (`isNSA`) or a nation may start, in display order. */
export function writablePaperTypes({
	settings,
	isNSA
}: {
	settings: PaperTypeSettings;
	isNSA: boolean;
}): PaperType[] {
	const byType: Partial<Record<PaperType, keyof PaperTypeSettings>> = isNSA
		? PAPER_TYPE_SETTINGS.nsa
		: PAPER_TYPE_SETTINGS.nation;
	return PAPER_TYPES.filter((type) => {
		const setting = byType[type];
		return setting !== undefined && settings[setting];
	});
}

/** The type a link asked for if it may be started, else the first that may, else none. */
export function pickPaperType<T extends PaperType>({
	requested,
	writable
}: {
	requested: string | null | undefined;
	writable: readonly T[];
}): T | undefined {
	return writable.find((type) => type === requested) ?? writable[0];
}
