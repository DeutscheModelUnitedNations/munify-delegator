import { toast } from 'svelte-sonner';
import { logger } from '#lib/logger';
import { m } from '#lib/paraglide/messages';

/**
 * Puts text on the clipboard and says how it went: `success` on success, `failure` (or the generic
 * "copy failed") when the browser refuses (insecure context, permission denied, no focus).
 * Answers whether it worked.
 */
export async function copyText({
	text,
	success,
	failure
}: {
	text: string;
	success: string;
	failure?: string;
}): Promise<boolean> {
	try {
		await navigator.clipboard.writeText(text);
	} catch (error) {
		logger.warn('Copying to the clipboard failed', error);
		toast.error(failure ?? m.copyFailed());
		return false;
	}
	toast.success(success);
	return true;
}
