import { describe, expect, it } from 'vitest';
import { captureSet, clipsToRecord, encodeCommands, marketingShot } from './marketing';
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

describe('clipsToRecord', () => {
	it('records nothing for the manual', () => {
		expect(clipsToRecord()).toEqual([]);
		expect(clipsToRecord('team/')).toEqual([]);
	});

	it('records munify.cloud’s clips for marketing/, by name', () => {
		const [clip] = clipsToRecord('marketing/');
		expect(clip.name).toBe('assignment-sighting');
		expect(clip.shot.viewport).toEqual({ width: 1600, height: 1000 });
		expect(clipsToRecord('marketing/assignment')).toHaveLength(1);
		expect(clipsToRecord('marketing/seat')).toEqual([]);
	});

	it('turns the cards with the arrow keys and rates none', async () => {
		const keys: string[] = [];
		const page = {
			waitForTimeout: async () => {},
			keyboard: { press: async (key: string) => void keys.push(key) }
		};
		// TYPE-SAFETY-EXCEPTION: a stand-in for the two Page methods the clip uses
		await clipsToRecord('marketing/')[0].record(page as never);
		expect(keys).toEqual(['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowLeft']);
	});
});

describe('encodeCommands', () => {
	const commands = encodeCommands({ input: '/tmp/a.webm', from: 3.456, base: '/clips/x' });

	it('cuts the page load from every output', () => {
		for (const args of commands) {
			expect(args.slice(0, 5)).toEqual(['-y', '-ss', '3.46', '-i', '/tmp/a.webm']);
		}
	});

	it('writes MP4, WebM and the poster', () => {
		expect(commands.map((args) => args.at(-1))).toEqual([
			'/clips/x.mp4',
			'/clips/x.webm',
			'/clips/x.jpg'
		]);
	});
});
