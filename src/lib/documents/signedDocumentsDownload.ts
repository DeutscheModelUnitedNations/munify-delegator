/** Where a person downloads the one PDF of everything they signed in a conference. */
export const signedDocumentsPdfPath = (conferenceId: string) =>
	`/dashboard/${conferenceId}/documents/signed-pdf`;
