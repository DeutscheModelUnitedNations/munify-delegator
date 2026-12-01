/** Whether a deadline (payment, postal registration) lies ahead or has passed; `undefined` without one. */
export function deadlineState({
	deadline,
	now
}: {
	deadline: Date | string | null | undefined;
	now: Date;
}): 'open' | 'overdue' | undefined {
	if (!deadline) return undefined;
	return new Date(deadline).getTime() < now.getTime() ? 'overdue' : 'open';
}
