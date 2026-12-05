import type { Component } from 'svelte';

/** One step of an animated guide (`PostalGuide`, and the payment guide that shares its frame). */
export interface GuideStep {
	id: string;
	/** The looping animation (`scenes/Scene`). */
	scene: Component;
	title: () => string;
	text: () => string;
	/** Highlighted below the text. */
	warning?: () => string;
	/** Marked by a big exclamation mark. */
	important?: boolean;
	/** What the list at the end says of it; nothing for the introduction. */
	done?: readonly { icon: string; text: () => string; dont?: boolean }[];
}

/** What the postal guide goes through, in the order it is done: from reading to the envelope. */
