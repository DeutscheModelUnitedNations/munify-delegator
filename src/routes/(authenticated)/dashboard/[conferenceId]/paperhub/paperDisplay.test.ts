import { describe, expect, test } from 'vitest';
import { get } from 'svelte/store';
import { createEmptyResolution } from '#lib/components/paper/editor/resolution/index';
import { editorContentStore, resolutionStore } from '#lib/components/paper/editor/editorStore';
import { getFullTranslatedCountryNameFromISO3Code } from '#lib/utils/nationTranslationHelper.svelte.js';
import { translatePaperType } from '#lib/utils/enumTranslations';
import {
	authorConferenceLabel,
	buildResolutionHeaderData,
	currentEditorContent,
	loadPaperIntoEditor,
	paperEntityName,
	paperTitle,
	resolutionHeader,
	type PaperConferenceInfo,
	type PaperIdentity,
	versionHeading
} from './paperDisplay';

const year = new Date().getFullYear();

function workingPaper(overrides: Partial<PaperIdentity> = {}): PaperIdentity {
	return {
		id: 'paper-0000abcdef',
		type: 'WORKING_PAPER',
		agendaItem: {
			title: 'Climate change',
			committee: { abbreviation: 'GA', name: 'General Assembly', resolutionHeadline: 'Resolves' }
		},
		delegation: {
			assignedRole: {
				kind: 'NATION',
				name: null,
				icon: null,
				nation: { alpha2Code: 'DE', alpha3Code: 'DEU' }
			}
		},
		...overrides
	};
}

const conference: PaperConferenceInfo = {
	title: 'MUN-SH',
	longTitle: 'Model United Nations Schleswig-Holstein',
	emblemDataURL: 'data:image/png;base64,AAAA'
};

describe('paperTitle', () => {
	test('names the committee and agenda item', () => {
		expect(paperTitle(workingPaper())).toBe('GA: Climate change');
	});

	test('falls back to the paper type without an agenda item', () => {
		expect(paperTitle(workingPaper({ agendaItem: null }))).toBe(
			translatePaperType('WORKING_PAPER')
		);
	});
});

describe('paperEntityName', () => {
	test('prefers the nation, then the non-state actor', () => {
		expect(paperEntityName(workingPaper().delegation)).toBe(
			getFullTranslatedCountryNameFromISO3Code('DEU')
		);
		expect(
			paperEntityName({
				assignedRole: { kind: 'NON_STATE_ACTOR', name: 'Amnesty', nation: null }
			})
		).toBe('Amnesty');
		expect(paperEntityName({ assignedRole: null })).toBeUndefined();
	});
});

describe('buildResolutionHeaderData', () => {
	test('has no header for papers other than working papers', () => {
		expect(
			buildResolutionHeaderData({ paper: workingPaper({ type: 'POSITION_PAPER' }), conference })
		).toBe(undefined);
	});

	test('fills the header from the paper and the conference', () => {
		expect(buildResolutionHeaderData({ paper: workingPaper(), conference })).toEqual({
			conferenceName: 'MUN-SH',
			conferenceTitle: 'Model United Nations Schleswig-Holstein',
			committeeAbbreviation: 'GA',
			committeeFullName: 'General Assembly',
			committeeResolutionHeadline: 'Resolves',
			documentNumber: `WP/${year}/abcdef`,
			topic: 'Climate change',
			authoringDelegation: getFullTranslatedCountryNameFromISO3Code('DEU'),
			conferenceEmblem: 'data:image/png;base64,AAAA'
		});
	});

	test('falls back to the short title when there is no long one', () => {
		const header = buildResolutionHeaderData({
			paper: workingPaper(),
			conference: {
				title: 'MUN-SH',
				longTitle: null,
				emblemDataURL: null
			}
		});
		expect(header?.conferenceTitle).toBe('MUN-SH');
		expect(header?.conferenceEmblem).toBeUndefined();
	});

	test('uses generic names without a conference or agenda item', () => {
		const header = buildResolutionHeaderData({
			paper: workingPaper({
				agendaItem: null,
				delegation: {
					assignedRole: {
						kind: 'NON_STATE_ACTOR',
						name: 'Amnesty',
						icon: null,
						nation: null
					}
				}
			}),
			conference: undefined
		});
		expect(header).toEqual({
			conferenceName: 'Model UN',
			conferenceTitle: 'Model United Nations',
			committeeAbbreviation: undefined,
			committeeFullName: undefined,
			committeeResolutionHeadline: undefined,
			documentNumber: `WP/${year}/abcdef`,
			topic: undefined,
			authoringDelegation: 'Amnesty',
			conferenceEmblem: undefined
		});
	});

	test('leaves out a missing resolution headline', () => {
		const header = buildResolutionHeaderData({
			paper: workingPaper({
				agendaItem: {
					title: 'Water',
					committee: { abbreviation: 'SC', name: 'Security Council', resolutionHeadline: null }
				}
			}),
			conference: null
		});
		expect(header?.committeeResolutionHeadline).toBeUndefined();
		expect(header?.conferenceName).toBe('Model UN');
	});
});

describe('resolutionHeader', () => {
	test('prints a draft header without a committee or authoring delegation', () => {
		expect(
			resolutionHeader({
				conference,
				committee: undefined,
				topic: undefined,
				authoringDelegation: undefined,
				documentNumber: 'WP/DRAFT'
			})
		).toEqual({
			conferenceName: 'MUN-SH',
			conferenceTitle: 'Model United Nations Schleswig-Holstein',
			committeeAbbreviation: undefined,
			committeeFullName: undefined,
			committeeResolutionHeadline: undefined,
			documentNumber: 'WP/DRAFT',
			topic: undefined,
			authoringDelegation: undefined,
			conferenceEmblem: 'data:image/png;base64,AAAA'
		});
	});
});

describe('loadPaperIntoEditor', () => {
	test('starts a working paper without content from an empty resolution', () => {
		expect(loadPaperIntoEditor({ paper: workingPaper(), latestContent: undefined })).toEqual({
			validationError: null,
			invalidRawContent: null
		});
		expect(currentEditorContent('WORKING_PAPER')).toEqual(
			createEmptyResolution('General Assembly')
		);
	});

	test('loads a valid resolution into the resolution editor', () => {
		const resolution = createEmptyResolution('Security Council');
		expect(
			loadPaperIntoEditor({ paper: workingPaper({ agendaItem: null }), latestContent: resolution })
		).toEqual({
			validationError: null,
			invalidRawContent: null
		});
		expect(currentEditorContent('WORKING_PAPER')).toEqual(resolution);
	});

	test('hands back a working paper whose content is not a resolution', () => {
		const content = { committeeName: 'General Assembly', preamble: 'not a list' };
		const { validationError, invalidRawContent } = loadPaperIntoEditor({
			paper: workingPaper(),
			latestContent: content
		});
		expect(validationError).toEqual(expect.any(String));
		expect(invalidRawContent).toBe(content);
		expect(currentEditorContent('WORKING_PAPER')).toEqual(
			createEmptyResolution('General Assembly')
		);
	});

	test('loads other papers into the text editor', () => {
		const content = { type: 'doc', content: [] };
		const paper = workingPaper({ type: 'POSITION_PAPER' });
		expect(loadPaperIntoEditor({ paper, latestContent: content })).toEqual({
			validationError: null,
			invalidRawContent: null
		});
		expect(currentEditorContent('POSITION_PAPER')).toBe(content);
		loadPaperIntoEditor({ paper, latestContent: undefined });
		expect(get(editorContentStore)).toBe('');
		expect(resolutionStore.snapshot).toBeDefined();
	});
});

describe('versionHeading', () => {
	test("an author's version is saved", () => {
		expect(versionHeading({ version: 1, editedByTeam: false, editedBy: null })).toBe(
			'Version 1 gespeichert'
		);
	});

	test('the paper team reads who of the team edited a version', () => {
		expect(
			versionHeading({
				version: 2,
				editedByTeam: true,
				editedBy: { givenName: 'Rita', familyName: 'Review' }
			})
		).toBe('Version 2 bearbeitet von Rita Review');
	});

	test('the author reads only that the team edited it', () => {
		expect(versionHeading({ version: 2, editedByTeam: true, editedBy: null })).toBe(
			'Version 2 von einem Teammitglied bearbeitet'
		);
	});
});

describe('authorConferenceLabel', () => {
	test('names the first conference as such', () => {
		expect(authorConferenceLabel(1)).toBe('Erste Konferenz');
	});

	test('counts the later ones', () => {
		expect(authorConferenceLabel(3)).toBe('3. Konferenz');
	});
});
