<!--
	@component
	A document as the person filling it in sees it: the whole text, or one section of it, with the
	fields that show for their facts and answers. Answers go to `onAnswer`; nothing is saved here.
-->
<script lang="ts">
	import type { DocumentContent } from '#lib/documents/schema';
	import DocumentNodes from './DocumentNodes.svelte';
	import { sectionNodes, setDocumentView, type DocumentViewState } from './documentView';

	type Props = DocumentViewState & {
		content: DocumentContent;
		/** Only this section (`IMPLICIT_SECTION_ID`: the text outside sections). */
		sectionId?: string;
	};

	let { content, sectionId, ...state }: Props = $props();

	setDocumentView(() => state);

	const nodes = $derived(sectionNodes({ content, sectionId }));
</script>

<div class="prose max-w-none" data-testid="document-view">
	<DocumentNodes {nodes} />
</div>
