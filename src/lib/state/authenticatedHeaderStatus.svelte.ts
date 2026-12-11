export const headerState = $state<{
	openNavCallback: (() => void) | undefined;
}>({
	openNavCallback: undefined
});

export function setHeaderStatus(newValue: Partial<typeof headerState>) {
	if (newValue.openNavCallback) {
		headerState.openNavCallback = newValue.openNavCallback;
	}
}

/**
 * Takes the header's menu button away from a navigation that is going away - only if it is still
 * the one the button opens, so a navigation that took its place keeps it.
 */
export function releaseOpenNavCallback(callback: () => void) {
	if (headerState.openNavCallback === callback) headerState.openNavCallback = undefined;
}
