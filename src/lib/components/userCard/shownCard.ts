/** The person and conference the user card drawer shows */
export interface ShownCard {
	userId: string;
	conferenceId: string;
}

/**
 * What the drawer shows: the card the URL names, or - once it names none, as it does the instant
 * the card closes - the last one, so the content stays while the exit transition plays. The same
 * card keeps the same object, so the content is not handed new props for nothing.
 */
export function keepShownCard({
	last,
	userId,
	conferenceId
}: {
	last: ShownCard | null;
	userId: string | null;
	conferenceId: string | null;
}): ShownCard | null {
	if (!userId || !conferenceId) return last;
	if (last?.userId === userId && last.conferenceId === conferenceId) return last;
	return { userId, conferenceId };
}
