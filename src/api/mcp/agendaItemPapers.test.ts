import { buildClientSchema } from 'graphql';
import { describe, expect, it } from 'vitest';
import { schema as introspection } from '#lib/api/rumbleClient/schema';
import { createAppLinks } from './appLinks';
import {
	AGENDA_ITEM_PAPERS_QUERY,
	agendaItemPapers,
	agendaItemPapersDataSchema,
	agendaItemPapersInputSchema,
	MAX_TEXTS,
	placementOf,
	relationBetween
} from './agendaItemPapers';
import { checkedQuery } from './toolResults';

const tiptap = (text: string) => ({
	type: 'doc',
	content: [{ type: 'paragraph', content: [{ type: 'text', text }] }]
});

const nationPaper = ({
	id,
	code,
	status = 'SUBMITTED',
	type = 'POSITION_PAPER',
	text = `Text ${code}`
}: {
	id: string;
	code: string;
	status?: string;
	type?: string;
	text?: string;
}) => ({
	id,
	type,
	status,
	delegation: {
		id: `d-${id}`,
		assignedRole: { kind: 'NATION', name: null, nation: { alpha3Code: code } }
	},
	versions: [{ version: 2, content: tiptap(text) }]
});

const data = agendaItemPapersDataSchema.parse({
	committeeAgendaItem: {
		id: 'a1',
		title: 'Wasserknappheit',
		committee: { name: 'Generalversammlung', abbreviation: 'GV' },
		papers: [
			nationPaper({ id: 'ken', code: 'ken' }),
			nationPaper({ id: 'fra', code: 'fra', type: 'WORKING_PAPER' }),
			nationPaper({ id: 'gha', code: 'gha' }),
			nationPaper({ id: 'eth', code: 'eth', status: 'ACCEPTED' }),
			nationPaper({ id: 'tza', code: 'tza', status: 'DRAFT' }),
			nationPaper({ id: 'uga', code: 'uga', status: 'NOT_REVIEWED' }),
			{
				id: 'nsa',
				type: 'POSITION_PAPER',
				status: 'CHANGES_REQUESTED',
				delegation: {
					id: 'd-nsa',
					assignedRole: { kind: 'NON_STATE_ACTOR', name: 'Amnesty International', nation: null }
				},
				versions: [{ version: 1, content: JSON.stringify(tiptap('Menschenrechte zuerst')) }]
			}
		]
	},
	conference: { messagingEnabled: true }
});

describe('relationBetween', () => {
	it('names the closest relation that holds', () => {
		expect(relationBetween({ from: 'KEN', to: 'eth' })).toBe('neighbour');
		expect(relationBetween({ from: 'KEN', to: 'RWA' })).toBe('sameSubregion');
		expect(relationBetween({ from: 'KEN', to: 'GHA' })).toBe('sameRegionalGroup');
		expect(relationBetween({ from: 'KEN', to: 'FRA' })).toBeNull();
	});

	it('answers null for the same role, non-nations and unknown codes', () => {
		expect(relationBetween({ from: 'KEN', to: 'ken' })).toBeNull();
		expect(relationBetween({ from: 'KEN', to: null })).toBeNull();
		expect(relationBetween({ from: 'KEN', to: 'XXX' })).toBeNull();
	});

	it('places nations in their regional group', () => {
		expect(placementOf('ken')).toMatchObject({
			regionalGroup: 'African Group',
			region: 'Africa',
			subregion: 'Eastern Africa'
		});
		expect(placementOf(null)).toBeUndefined();
	});
});

describe('agendaItemPapers', () => {
	const links = createAppLinks({ origin: 'https://delegator.example.org', conferenceId: 'c1' });

	it('lists the readable papers closest to the reviewed one first, without it', () => {
		const answer = agendaItemPapers({ data, input: { relatedTo: 'ken' }, links });
		expect(answer?.papers.map((paper) => [paper.paperId, paper.relation])).toEqual([
			['eth', 'neighbour'],
			['gha', 'sameRegionalGroup'],
			['nsa', null],
			['fra', null]
		]);
		expect(answer?.relatedTo).toMatchObject({
			paperId: 'ken',
			role: 'ken',
			subregion: 'Eastern Africa'
		});
		expect(answer?.messagingEnabled).toBe(true);
	});

	it('leaves out drafts, which delegates cannot read', () => {
		const answer = agendaItemPapers({ data, input: {}, links });
		expect(answer?.papers.map((paper) => paper.paperId)).not.toContain('tza');
	});

	it('leaves out papers sent back without a review, which delegates cannot read either', () => {
		const answer = agendaItemPapers({ data, input: {}, links });
		expect(answer?.papers.map((paper) => paper.paperId)).not.toContain('uga');
		expect(answer?.papers).toHaveLength(5);
	});

	it('links the participant view and gives texts only when asked', () => {
		const answer = agendaItemPapers({
			data,
			input: { relatedTo: 'ken', textOf: ['eth', 'nsa'] },
			links
		});
		const eth = answer?.papers.find((paper) => paper.paperId === 'eth');
		expect(eth).toMatchObject({
			readUrl: 'https://delegator.example.org/dashboard/c1/paperhub/view/eth',
			reviewUrl: 'https://delegator.example.org/dashboard/c1/paperhub/eth',
			text: 'Text eth',
			regionalGroup: 'African Group'
		});
		expect(answer?.papers.find((paper) => paper.paperId === 'nsa')).toMatchObject({
			role: 'Amnesty International',
			roleKind: 'NON_STATE_ACTOR',
			text: 'Menschenrechte zuerst'
		});
		expect(answer?.papers.find((paper) => paper.paperId === 'gha')).not.toHaveProperty('text');
	});

	it('says which asked-for papers it does not list', () => {
		const answer = agendaItemPapers({
			data,
			input: { relatedTo: 'nope', textOf: ['tza', 'eth'] },
			links
		});
		expect(answer?.relatedToNotFound).toBe(true);
		expect(answer?.textNotFound).toEqual(['tza']);
		expect(answer?.papers.every((paper) => paper.relation === null)).toBe(true);
	});

	it('answers nothing for an agenda item the caller cannot read', () => {
		expect(
			agendaItemPapers({ data: { committeeAgendaItem: null, conference: null }, input: {} })
		).toBeUndefined();
	});

	it('caps the texts per call', () => {
		const ids = Array.from({ length: MAX_TEXTS + 1 }, (_, index) => `p${index}`);
		expect(agendaItemPapersInputSchema.safeParse({ textOf: ids }).success).toBe(false);
	});

	it('asks a query the API accepts', () => {
		expect(() =>
			checkedQuery({
				schema: buildClientSchema(introspection),
				query: AGENDA_ITEM_PAPERS_QUERY,
				variables: { agendaItemId: 'a1', conferenceId: 'c1' }
			})
		).not.toThrow();
	});
});
