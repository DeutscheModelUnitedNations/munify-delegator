<!--
	@component
	A document as the person filling it in sees it: its text with the
	fields that show for their facts and answers. Answers go to `onAnswer`; nothing is saved here.
-->
<script lang="ts">
	import type { DocumentContent } from '#lib/documents/schema';
	import DocumentNodes from './DocumentNodes.svelte';
	import { setDocumentView, type DocumentViewState } from './documentView';

	type Props = DocumentViewState & {
		content: DocumentContent;
	};

	let { content, ...state }: Props = $props();

	setDocumentView(() => state);
</script>

<div class="prose max-w-none" data-testid="document-view">
	<DocumentNodes nodes={content.content} />
</div>
