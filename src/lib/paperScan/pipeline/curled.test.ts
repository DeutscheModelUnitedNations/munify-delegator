// @vitest-environment node
import { expect, test } from 'vitest';
import { readPaper } from '../readPaper';
import { renderPdfPage, simulatePhoto } from '../scanSimulation';
import { describeScan, filledPage } from './cases';

describeScan('curled');

// Six millimetres off in the middle of the page: more than a box's frame is looked for at.
test(
	'a sheet bent farther than its boxes are found leaves them to a person',
	{ timeout: 60_000 },
	async () => {
		const ticked = ['mediaPhoto', 'mediaByDmun'] as const;
		for (const boxMark of ['cross', 'tick'] as const) {
			const { bytes, areas } = await filledPage({
				document: 'mediaConsent',
				page: 0,
				filled: ticked,
				boxMark
			});
			const picture = simulatePhoto({
				picture: await renderPdfPage({ bytes, dpi: 150 }),
				tilt: 0.03,
				noise: 15,
				curl: 0.03
			});
			const readings = readPaper({ picture, areas }) ?? [];
			expect(readings).toHaveLength(4);
			// what the marks say is where a box is, is paper, or the frame of the box above it
			for (const { field, state } of readings) expect(state, field).toBe('unclear');
		}
	}
);
