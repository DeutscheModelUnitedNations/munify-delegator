import { describe, expect, it } from 'vitest';
import {
	durationParts,
	durationText,
	messageHeatmapOptions,
	messageNetworkOptions,
	messageTimelineOptions,
	ringPosition,
	scaled,
	shareOf
} from './messageCharts';

describe('messageTimelineOptions', () => {
	it('stacks team, direct and groups per day', () => {
		const options = messageTimelineOptions({
			days: [
				{ label: '1 Dec', team: 1, direct: 2, groups: 3 },
				{ label: '2 Dec', team: 0, direct: 5, groups: 0 }
			],
			labels: { team: 'Team', direct: 'Direct', groups: 'Groups' }
		});
		expect(options.xAxis).toMatchObject({ data: ['1 Dec', '2 Dec'] });
		expect(options.series).toMatchObject([
			{ name: 'Team', stack: 'messages', data: [1, 0] },
			{ name: 'Direct', stack: 'messages', data: [2, 5] },
			{ name: 'Groups', stack: 'messages', data: [3, 0] }
		]);
	});
});

describe('messageHeatmapOptions', () => {
	const weekdays = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

	it('puts Monday on top and every slot at its hour', () => {
		const options = messageHeatmapOptions({
			hours: [
				{ weekday: 1, hour: 9, messages: 4 },
				{ weekday: 7, hour: 22, messages: 1 }
			],
			weekdays,
			seriesName: 'Messages'
		});
		expect(options.yAxis).toMatchObject({ data: weekdays.toReversed() });
		expect(options.series).toMatchObject([
			{
				data: [
					[9, 6, 4],
					[22, 0, 1]
				]
			}
		]);
		expect(options.visualMap).toMatchObject({ min: 0, max: 4 });
	});

	it('keeps a scale without messages', () => {
		expect(messageHeatmapOptions({ hours: [], weekdays, seriesName: 'x' }).visualMap).toMatchObject(
			{ max: 1 }
		);
	});
});

describe('messageNetworkOptions', () => {
	const options = messageNetworkOptions({
		nodes: [
			{ key: 'COMMITTEE:gv', label: 'GV', kind: 'COMMITTEE', sent: 12, received: 10 },
			{ key: 'ROLE:press', label: 'Presse', kind: 'ROLE', sent: 1, received: 3 }
		],
		edges: [
			{ from: 'COMMITTEE:gv', to: 'COMMITTEE:gv', messages: 9 },
			{ from: 'COMMITTEE:gv', to: 'ROLE:press', messages: 3 },
			{ from: 'ROLE:press', to: 'COMMITTEE:gv', messages: 1 }
		],
		seriesName: 'Direct'
	});

	it('puts the places on a circle, the biggest drawn largest', () => {
		expect(options.series).toMatchObject([
			{
				type: 'graph',
				layout: 'none',
				edgeSymbol: ['none', 'arrow'],
				data: [
					{ id: 'COMMITTEE:gv', name: 'GV', x: 0, y: -100, symbolSize: 48 },
					{ id: 'ROLE:press', name: 'Presse', x: 0, y: 100 },
					// the loop's point, outside GV and invisible
					{ id: 'COMMITTEE:gv#loop', name: 'GV', x: 0, y: -163, symbolSize: 0 }
				]
			}
		]);
	});

	it('draws directed edges and a loop through its point, thicker for more messages', () => {
		expect(options.series).toMatchObject([
			{
				edges: [
					{ source: 'COMMITTEE:gv', target: 'ROLE:press', value: 3 },
					{ source: 'ROLE:press', target: 'COMMITTEE:gv', value: 1 },
					{
						source: 'COMMITTEE:gv',
						target: 'COMMITTEE:gv#loop',
						value: 9,
						symbol: ['none', 'none'],
						lineStyle: { width: 10 }
					},
					{ source: 'COMMITTEE:gv#loop', target: 'COMMITTEE:gv', value: 9 }
				]
			}
		]);
	});
});

describe('ringPosition', () => {
	it('starts on top and goes clockwise', () => {
		expect(ringPosition({ index: 0, count: 4, radius: 10 })).toEqual({ x: 0, y: -10 });
		expect(ringPosition({ index: 1, count: 4, radius: 10 })).toEqual({ x: 10, y: 0 });
	});
});

describe('scaled', () => {
	it('runs from min to max and is min for nothing', () => {
		expect(scaled({ value: 0, largest: 10, min: 1, max: 5 })).toBe(1);
		expect(scaled({ value: 10, largest: 10, min: 1, max: 5 })).toBe(5);
		expect(scaled({ value: 3, largest: 0, min: 1, max: 5 })).toBe(1);
	});
});

describe('durationParts', () => {
	it('uses the largest two units that matter', () => {
		expect(durationParts(42)).toEqual({ unit: 'minutes', minutes: 42 });
		expect(durationParts(135)).toEqual({ unit: 'hours', hours: 2, minutes: 15 });
		expect(durationParts(3 * 24 * 60 + 5 * 60 + 7)).toEqual({ unit: 'days', days: 3, hours: 5 });
	});
});

describe('shareOf', () => {
	it('rounds to whole percent and is 0 of nothing', () => {
		expect(shareOf({ part: 1, whole: 3 })).toBe(33);
		expect(shareOf({ part: 1, whole: 0 })).toBe(0);
	});
});

describe('durationText', () => {
	const texts = {
		days: ({ days, hours }: { days: number; hours: number }) => `${days}d ${hours}h`,
		hours: ({ hours, minutes }: { hours: number; minutes: number }) => `${hours}h ${minutes}m`,
		minutes: ({ minutes }: { minutes: number }) => `${minutes}m`
	};

	it('words the duration in its largest units', () => {
		expect(durationText({ minutes: 5, texts })).toBe('5m');
		expect(durationText({ minutes: 61, texts })).toBe('1h 1m');
		expect(durationText({ minutes: 1500, texts })).toBe('1d 1h');
	});

	it('is a dash without a duration', () => {
		expect(durationText({ minutes: null, texts })).toBe('–');
	});
});
