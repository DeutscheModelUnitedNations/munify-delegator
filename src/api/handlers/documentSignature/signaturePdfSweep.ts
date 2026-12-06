import { APP_URL } from '$app/env/private';
import { beforeShutdown, isShuttingDown } from '#api/services/shutdown';
import { logger } from '#lib/logger';
import { renderMissingSignaturePdfs } from './documentSignatureService';

/**
 * Makes the PDFs of signatures whose render failed when they were signed (Typst missing, the
 * bucket away), and sends the confirmation mail they held back: every few minutes, with the
 * server. The signature counts without its PDF, which is the evidence copy for the person and the
 * team.
 */

const SWEEP_MS = 5 * 60_000;

let started = false;

async function sweep() {
	if (isShuttingDown()) return;
	try {
		const { rendered, failed } = await renderMissingSignaturePdfs({ origin: APP_URL });
		if (rendered > 0 || failed > 0)
			logger.info('Rendered missing signature PDFs', { rendered, failed });
	} catch (error) {
		logger.error('Rendering missing signature PDFs failed', error);
	}
}

export function startSignaturePdfSweep() {
	if (started) return;
	started = true;
	const timer = setInterval(() => void sweep(), SWEEP_MS);
	timer.unref();
	beforeShutdown(async () => clearInterval(timer));
}
