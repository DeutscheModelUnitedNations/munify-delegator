import {
	type FormPath,
	type FormPathLeaves,
	type SuperForm,
	fieldProxy,
	fileProxy
} from 'sveltekit-superforms';
import type { Attachment } from 'svelte/attachments';
import { fromStore } from 'svelte/store';

/**
 * What `FormImage` and `FormPdf` share: a `File` field filled by a click or a dropped file, the
 * picked file with an object URL to preview it (released when it changes), and taking back a pick
 * or a removal of the stored file. `accepts` decides which dropped files count (the first one).
 */
export function createFileDrop<
	A extends Record<string, unknown>,
	B,
	N extends FormPathLeaves<A, File> & FormPath<A>
>({
	form,
	name,
	storedUrl,
	accepts
}: {
	form: () => SuperForm<A, B>;
	name: () => N;
	storedUrl: () => string | null;
	accepts: (file: File) => boolean;
}) {
	const file = $derived(fileProxy(form(), name()));
	const value = $derived(fieldProxy(form(), name()));
	let input = $state<HTMLInputElement>();
	let dragging = $state(false);
	const files = $derived(fromStore(file));
	const fieldValue = $derived(fromStore(value));

	const picked = $derived(files.current?.[0]);
	const removed = $derived(fieldValue.current === null && !!storedUrl());

	let pickedUrl = $state<string>();
	$effect(() => {
		if (!picked) {
			pickedUrl = undefined;
			return;
		}
		const url = URL.createObjectURL(picked);
		pickedUrl = url;
		return () => URL.revokeObjectURL(url);
	});

	function setFiles(files: FileList) {
		if (!input) return;
		input.files = files;
		// bind:files listens for change; assigning `files` does not fire it
		input.dispatchEvent(new Event('change', { bubbles: true }));
	}

	/** Remembers the file input, so drops and clearing can set its files. */
	const inputRef: Attachment<HTMLInputElement> = (node) => {
		input = node;
		return () => {
			if (input === node) input = undefined;
		};
	};

	return {
		/** The field's file store, for `bind:files={$file}` on the input. */
		get file() {
			return file;
		},
		inputRef,
		get dragging() {
			return dragging;
		},
		get picked() {
			return picked;
		},
		/** Whether the stored file is marked for removal. */
		get removed() {
			return removed;
		},
		/** What to preview: the picked file, else the stored one unless it is removed. */
		get source() {
			return pickedUrl ?? (removed ? null : storedUrl());
		},
		ondragover(event: DragEvent) {
			event.preventDefault();
			dragging = true;
		},
		ondragleave() {
			dragging = false;
		},
		ondrop(event: DragEvent) {
			event.preventDefault();
			dragging = false;
			const files = acceptedDrop({ files: event.dataTransfer?.files, accepts });
			if (files) setFiles(files);
		},
		/** Back to the stored file, from a picked file and from a removal alike. */
		clearPicked() {
			setFiles(new DataTransfer().files);
		},
		removeStored() {
			const field = name();
			// Through the form itself: the proxies cannot know that this field's schema takes `null`
			form().form.update(($form) => ({ ...$form, [field]: null }), { taint: true });
		}
	};
}

/** The dropped files, if the first of them is one the field takes; undefined otherwise. */
export function acceptedDrop<L extends ArrayLike<File>>({
	files,
	accepts
}: {
	files: L | undefined;
	accepts: (file: File) => boolean;
}) {
	const first = files?.[0];
	return first && accepts(first) ? files : undefined;
}
