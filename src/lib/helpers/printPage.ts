import { logger } from '#lib/logger';

/**
 * Opens the browser's print dialog; false where the browser cannot print. The Google app's
 * in-app browser on iOS replaces `window.print` with a call into a handler it does not have, and
 * that throws ("window.webkit.messageHandlers.print", #719).
 */
export function printPage(print: () => void = () => window.print()) {
	try {
		print();
		return true;
	} catch (error) {
		logger.warn('The browser could not print', error);
		return false;
	}
}
