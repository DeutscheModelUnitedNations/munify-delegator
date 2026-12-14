import { toast } from 'svelte-sonner';
import { client } from '#lib/api/rumbleClient/client';
import { m } from '#lib/paraglide/messages';
import { errorToastMessage } from '#lib/utils/toast';

/**
 * Marks a chat unread again, from a message on or from the latest one the reader did not write, and
 * says so in a toast. Answers whether anything was marked; a failure is told by the toast and
 * answers false.
 */
export async function markChatUnread({
	chatId,
	messageId
}: {
	chatId: string;
	messageId?: string;
}) {
	const promise = Promise.resolve(client.mutate.markChatUnread({ __args: { chatId, messageId } }));
	toast.promise(promise, {
		loading: m.chatSaving(),
		success: (marked) => (marked ? m.chatMarkedUnread() : m.chatNothingToMarkUnread()),
		error: errorToastMessage
	});
	return promise.catch(() => false);
}
