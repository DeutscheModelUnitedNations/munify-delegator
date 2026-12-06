import { describe, expect, it } from 'vitest';
import { stepOverview } from './stepOverview';

describe('stepOverview', () => {
	it('lists every step after the info, with the step icons and the signature for documents', () => {
		const overview = stepOverview([
			{ step: 'info', title: 'Worum es geht' },
			{ step: 'details', title: 'Deine Angaben' },
			{ step: 'document:contract', title: 'Vertrag' },
			{ step: 'done', title: 'Alles unterschrieben' }
		]);
		expect(overview.map(({ step, icon }) => [step, icon])).toEqual([
			['details', 'identification-card'],
			['document:contract', 'signature'],
			['done', 'flag-checkered']
		]);
		expect(overview.every((item) => item.hint.length > 0)).toBe(true);
	});
});
