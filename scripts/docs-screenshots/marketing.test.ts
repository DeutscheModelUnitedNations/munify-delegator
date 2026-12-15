import { describe, expect, it } from 'vitest';
import { captureSet, marketingShot, onlyVideo, selectByName, wantsVideo } from './marketing';
import { SHOTS } from './shots';

describe('marketingShot', () => {
	it('names the shot as munify.cloud files it and captures it at 1600 px', () => {
		const [shot] = SHOTS;
		expect(marketingShot({ shot, name: 'x' })).toEqual({
			...shot,
			id: 'x',
			viewport: { width: 1600, height: 1000 }
		});
	});
});

describe('captureSet', () => {
	it('captures the manual by default', () => {
		expect(captureSet()).toEqual({ marketing: false, shots: SHOTS, filter: undefined });
		expect(captureSet('team/').filter).toBe('team/');
	});

	it('captures the munify.cloud shots for marketing/', () => {
		const set = captureSet('marketing/');
		expect(set.marketing).toBe(true);
		expect(set.filter).toBe('');
		expect(set.shots.map((s) => s.id)).toEqual([
			'assignment-sighting',
			'dashboard-preparation',
			'seat-planning'
		]);
	});

	it('narrows them by name', () => {
		expect(captureSet('marketing/seat').filter).toBe('seat');
	});
});

describe('wantsVideo', () => {
	it('records the video with all of munify.cloud’s media, or alone', () => {
		expect(wantsVideo('marketing/')).toBe(true);
		expect(wantsVideo('marketing/video')).toBe(true);
	});

	it('leaves it out of the manual and of single marketing shots', () => {
		expect(wantsVideo()).toBe(false);
		expect(wantsVideo('team/')).toBe(false);
		expect(wantsVideo('marketing/seat')).toBe(false);
	});

	it('takes only the exact name', () => {
		expect(wantsVideo('marketing/videography')).toBe(false);
	});
});

describe('onlyVideo', () => {
	it('is the video alone, without the shots', () => {
		expect(onlyVideo('marketing/video')).toBe(true);
		expect(onlyVideo('marketing/')).toBe(false);
		expect(onlyVideo('marketing/videography')).toBe(false);
		expect(onlyVideo()).toBe(false);
	});
});

describe('selectByName', () => {
	const items = [{ name: 'speakers-list' }, { name: 'projector' }, { name: 'status' }];

	it('keeps every item without names', () => {
		expect(selectByName({ items })).toBe(items);
	});

	it('keeps the named items in their order', () => {
		expect(selectByName({ items, names: ['status', 'projector'] })).toEqual([
			{ name: 'projector' },
			{ name: 'status' }
		]);
	});

	it('refuses a name it does not know', () => {
		expect(() => selectByName({ items, names: ['projetor'] })).toThrow('Unknown names: projetor');
	});
});
