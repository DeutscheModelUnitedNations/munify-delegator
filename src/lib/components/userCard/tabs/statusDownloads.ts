import formatNames from '#lib/helpers/formatNames';

type Text = string | null | undefined;

/** A downloaded document's file name: the family name, then the given name, then what it is. */
export function documentFileName({
	user,
	document
}: {
	user: { givenName: Text; familyName: Text };
	document: 'certificate';
}) {
	const name = formatNames({
		givenName: user.givenName ?? undefined,
		familyName: user.familyName ?? undefined,
		options: {
			givenNameFirst: false,
			delimiter: '_'
		}
	});
	return `${name}_${document}.pdf`;
}

/** What a certificate prints, or undefined while the API cannot sign one for the person. */
export function certificateContentsOf(
	signed:
		| {
				code?: string | null;
				fullName?: string | null;
				sessions: readonly string[];
		  }
		| null
		| undefined
) {
	if (!signed?.fullName || !signed.code) return undefined;
	return {
		fullName: signed.fullName,
		code: signed.code,
		sessions: [...signed.sessions]
	};
}
