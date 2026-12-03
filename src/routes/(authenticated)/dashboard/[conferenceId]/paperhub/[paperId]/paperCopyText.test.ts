import { describe, expect, test } from 'vitest';
import type { Resolution } from '#lib/components/paper/editor/resolution/index';
import { paperCopyText, resolutionPlainText } from './paperCopyText';

const text = (id: string, content: string) => ({ type: 'text' as const, id, content });

const resolution: Resolution = {
	committeeName: 'General Assembly',
	preamble: [
		{ id: 'p1', content: 'Recalling its earlier resolutions,' },
		{ id: 'p2', content: '   ' },
		{ id: 'p3', content: 'Deeply concerned about water scarcity' }
	],
	operative: [
		{ id: 'o1', blocks: [text('b1', 'Calls upon all member states to act;')] },
		{ id: 'o2', blocks: [text('b2', '')] },
		{
			id: 'o3',
			blocks: [
				text('b3', 'Requests the Secretary-General to'),
				{
					type: 'subclauses',
					id: 'b4',
					items: [
						{ id: 's1', blocks: [text('b5', 'report annually')] },
						{
							id: 's2',
							blocks: [
								text('b6', 'establish a fund for'),
								{
									type: 'subclauses',
									id: 'b7',
									items: [
										{ id: 's3', blocks: [text('b8', 'wells')] },
										{ id: 's4', blocks: [text('b9', 'pipelines.')] }
									]
								}
							]
						}
					]
				}
			]
		}
	]
};

describe('resolutionPlainText', () => {
	test('lays the resolution out like its PDF', () => {
		expect(resolutionPlainText({ resolution, header: { topic: 'Water for all' } })).toBe(
			[
				'Water for all',
				'The General Assembly,',
				'Recalling its earlier resolutions,',
				'Deeply concerned about water scarcity,',
				'1. Calls upon all member states to act;',
				[
					'2. Requests the Secretary-General to;',
					'    (a) report annually;',
					'    (b) establish a fund for;',
					'        (i) wells;',
					'        (ii) pipelines.'
				].join('\n')
			].join('\n\n')
		);
	});

	test('numbers only the clauses it shows and ends the last one with a full stop', () => {
		const short: Resolution = {
			committeeName: 'Security Council',
			preamble: [],
			operative: [
				{ id: 'o1', blocks: [text('b1', '')] },
				{ id: 'o2', blocks: [text('b2', 'Decides to remain seized of the matter;')] }
			]
		};
		expect(resolutionPlainText({ resolution: short })).toBe(
			'The Security Council,\n\n1. Decides to remain seized of the matter.'
		);
	});

	test('prefers the committee headline of the header', () => {
		const empty: Resolution = { committeeName: 'GA', preamble: [], operative: [] };
		expect(
			resolutionPlainText({
				resolution: empty,
				header: { committeeResolutionHeadline: 'Die Generalversammlung' }
			})
		).toBe('Die Generalversammlung,');
		expect(
			resolutionPlainText({ resolution: empty, header: { committeeFullName: 'General Assembly' } })
		).toBe('The General Assembly,');
	});

	test('keeps continuation text after subclauses', () => {
		const continued: Resolution = {
			committeeName: 'GA',
			preamble: [],
			operative: [
				{
					id: 'o1',
					blocks: [
						text('b1', 'Urges states to'),
						{
							type: 'subclauses',
							id: 'b2',
							items: [{ id: 's1', blocks: [text('b3', 'cooperate')] }]
						},
						text('b4', 'without delay')
					]
				}
			]
		};
		expect(resolutionPlainText({ resolution: continued })).toBe(
			'The GA,\n\n1. Urges states to;\n    (a) cooperate;\n    without delay.'
		);
	});
});

describe('paperCopyText', () => {
	test('copies a position paper as its paragraphs and lists', () => {
		const content = {
			type: 'doc',
			content: [
				{ type: 'heading', content: [{ type: 'text', text: 'Germany' }] },
				{
					type: 'paragraph',
					content: [
						{ type: 'text', text: 'Water is ' },
						{ type: 'text', text: 'scarce', marks: [{ type: 'bold' }] },
						{ type: 'text', text: '.' }
					]
				},
				{
					type: 'bulletList',
					content: [
						{
							type: 'listItem',
							content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Wells' }] }]
						},
						{
							type: 'listItem',
							content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Pipes' }] }]
						}
					]
				}
			]
		};
		expect(paperCopyText({ type: 'POSITION_PAPER', content })).toBe(
			'Germany\n\nWater is scarce.\n\n• Wells\n• Pipes'
		);
	});

	test('copies a working paper as a resolution under the given header', () => {
		expect(
			paperCopyText({ type: 'WORKING_PAPER', content: resolution, header: { topic: 'Water' } })
		).toBe(resolutionPlainText({ resolution, header: { topic: 'Water' } }));
	});

	test('copies nothing without content or from a working paper that is no resolution', () => {
		expect(paperCopyText({ type: 'POSITION_PAPER', content: undefined })).toBe('');
		expect(paperCopyText({ type: 'WORKING_PAPER', content: '' })).toBe('');
		expect(paperCopyText({ type: 'WORKING_PAPER', content: { type: 'doc', content: [] } })).toBe(
			''
		);
	});
});
