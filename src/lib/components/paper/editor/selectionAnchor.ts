import { posToDOMRect, type Editor } from '@tiptap/core';
import type { BubbleMenuPluginProps } from '@tiptap/extension-bubble-menu';
import { NodeSelection } from '@tiptap/pm/state';

type VirtualElement = NonNullable<
	ReturnType<NonNullable<BubbleMenuPluginProps['getReferencedVirtualElement']>>
>;
type Rect = ReturnType<VirtualElement['getBoundingClientRect']>;

const anchorAt = (rect: Rect): VirtualElement => ({
	getBoundingClientRect: () => rect,
	getClientRects: () => [rect]
});

/**
 * Where a bubble menu points: the editor's selection, like TipTap's own positioning, but without
 * throwing. TipTap measures the selection on resize, scroll and after a delay; when that runs while
 * the editor's DOM no longer matches its document (the browser changed a text node before
 * ProseMirror read the change back, content replaced from outside), ProseMirror asks the text node
 * for an offset past its end and the browser throws `IndexSizeError` (#753), uncaught in a timer.
 * Then the menu stays where it last was (or at the editor) until the next update measures again.
 * `undefined` while the editor is not in the page, as TipTap does (it skips positioning then).
 */
export function createSelectionAnchor(editor: Editor) {
	let lastRect: Rect | undefined;
	return (): VirtualElement | null => {
		if (editor.isDestroyed) return null;
		const { view } = editor;
		if (!view.dom.parentNode) return null;
		const { selection } = view.state;
		try {
			const node = selection instanceof NodeSelection ? view.nodeDOM(selection.from) : null;
			const rect =
				node instanceof HTMLElement
					? node.getBoundingClientRect()
					: posToDOMRect(view, selection.from, selection.to);
			lastRect = rect;
			return anchorAt(rect);
		} catch {
			return anchorAt(lastRect ?? view.dom.getBoundingClientRect());
		}
	};
}
