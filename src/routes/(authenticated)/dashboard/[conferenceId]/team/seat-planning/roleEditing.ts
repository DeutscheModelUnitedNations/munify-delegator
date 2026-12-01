import { m } from '#lib/paraglide/messages';
import { toast } from 'svelte-sonner';

/** Saves one field of a role; a refused change puts the saved value back into the input. */
export async function saveField({
	input,
	saved,
	save
}: {
	input: HTMLInputElement;
	saved: string | number;
	save: () => Promise<unknown>;
}) {
	try {
		await save();
		toast.success(m.saved());
	} catch {
		// the failure is toasted globally
		input.value = String(saved);
	}
}
