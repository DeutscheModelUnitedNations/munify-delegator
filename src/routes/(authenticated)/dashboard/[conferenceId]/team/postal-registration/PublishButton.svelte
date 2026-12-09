<!--
	@component
	Publish for a conference document: off while the draft is exactly the current version (nothing
	unsaved, same title, text, linked versions and guardians setting as on its last publish), on
	otherwise.
-->
<script lang="ts">
	import { m } from '#lib/paraglide/messages';
	import { draftIsPublished } from '#lib/documents/publishState';
	import type { DocumentKind } from '#lib/documents/schema';
	import type { DocumentSettings } from '#lib/components/documents/documentSettings';

	interface Props {
		kind: DocumentKind;
		settings: DocumentSettings;
		content: unknown;
		/** Whether something is not saved yet. */
		dirty: boolean;
		/** The current version, if any. */
		current: { hash: string; needsGuardianSignature: boolean } | undefined;
		/** Linked candidates: id → hash of their current version. */
		referenceHashes: ReadonlyMap<string, string>;
		onclick: () => void;
	}

	let { kind, settings, content, dirty, current, referenceHashes, onclick }: Props = $props();

	const upToDate = $derived(
		!dirty &&
			(await draftIsPublished({
				kind,
				title: settings.title,
				guardiansSign: settings.guardiansSign,
				content,
				current,
				referenceHashes
			}))
	);
</script>

<!-- up to date it says so quietly; with something new to publish it is the bar's one strong button -->
<button
	type="button"
	class={['btn btn-sm', upToDate ? 'btn-ghost text-success' : 'btn-primary']}
	data-tour="team.documents.publish"
	disabled={upToDate}
	title={upToDate ? m.documentPublishUpToDate() : undefined}
	{onclick}
>
	<i
		aria-hidden="true"
		class={upToDate ? 'ph-duotone ph-check-circle' : 'ph-duotone ph-paper-plane-tilt'}
	></i>
	{upToDate ? m.documentPublished() : m.documentPublish()}
</button>
