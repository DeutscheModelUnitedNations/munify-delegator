<!--
	@component
	Publish for a conference document: off while the draft is exactly the current version (nothing
	unsaved, same title, text and linked versions as on its last publish), on otherwise.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { draftIsPublished } from '#lib/documents/publishState';
	import type { DocumentKind } from '#lib/documents/schema';

	interface Props {
		kind: DocumentKind;
		title: string;
		content: unknown;
		/** Whether something is not saved yet. */
		dirty: boolean;
		currentHash: string | undefined;
		/** Linked candidates: id → hash of their current version. */
		referenceHashes: ReadonlyMap<string, string>;
		onclick: () => void;
	}

	let { kind, title, content, dirty, currentHash, referenceHashes, onclick }: Props = $props();

	const upToDate = $derived(
		!dirty && (await draftIsPublished({ kind, title, content, currentHash, referenceHashes }))
	);
</script>

<button
	type="button"
	class="btn btn-success btn-sm"
	data-tour="team.documents.publish"
	disabled={upToDate}
	title={upToDate ? m.documentPublishUpToDate() : undefined}
	{onclick}
>
	<i aria-hidden="true" class="ph-duotone ph-paper-plane-tilt"></i>
	{m.documentPublish()}
</button>
