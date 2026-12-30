import { validated } from '#api/services/argSchemas';
import { queryField, mutationField, enumType, inputType, objectType } from '#api/rumble';
import { POSTAL_DOCUMENTS } from '#lib/paperScan/pageAreas';
import { assertCanIssuePrintCodes } from './signedCodePermissions';
import { documentCodesArgsSchema, issueLiveCode, issuePrintCodes } from './signedCodeService';
import { signedCodeKeys } from './signingKeys';

const SignedCode = objectType('SignedCode', {
	description:
		'A signed code in the scanner safe alphabet; `signedCodeLink` (`#lib/signedCode/signedCode`) makes it the link a QR code shows.',
	fields: { code: 'String' }
});

const PostalDocumentEnum = enumType('PostalDocument', { values: POSTAL_DOCUMENTS });

const ClearSpanInput = inputType('ClearSpanInput', {
	description: 'A part of a field, in millimetres from its top.',
	fields: { top: 'Float', bottom: 'Float' }
});

const PrintedInkInput = inputType('PrintedInkInput', {
	description: 'What a page prints in one of its fields itself, as shares of the field.',
	fields: {
		field: 'String',
		ink: 'Float',
		core: { type: 'Float', description: 'The share of its middle.' },
		clear: {
			type: ClearSpanInput,
			nullable: true,
			description: "The part of a line's field between the template's own lines."
		}
	}
});

const PrintedPageInput = inputType('PrintedPageInput', {
	description: 'A page of the application documents.',
	fields: {
		document: PostalDocumentEnum,
		page: { type: 'Int', description: "Which page of the document's template, from 0." },
		width: { type: 'Float', description: 'The page size in points.' },
		height: 'Float',
		printedInk: {
			type: [PrintedInkInput],
			nullable: true,
			description:
				'The fields the page prints something in before anybody fills them in. Null when nobody measured it: a person looks at all fields of the page then.'
		}
	}
});

const SignedCodeKey = objectType('SignedCodeKey', {
	description: 'A public key signed codes are checked against.',
	fields: {
		kid: { type: 'Int', description: 'The key id codes name in their `kid` header.' },
		publicKey: { type: 'String', description: 'The Ed25519 public key, raw and base64url.' }
	}
});

mutationField('issueNametagCode', {
	description:
		"A fresh code for the caller's digital nametag in the conference, good for ten minutes, to show as a QR code for the team to scan. A mutation so no client cache can hand back an old, expired one; it writes nothing, so it publishes nothing. Only ever the caller's own id is signed.",
	type: SignedCode,
	args: { conferenceId: 'ID' },
	resolve: async ({ args, context: ctx }) => ({
		code: await issueLiveCode({
			userId: ctx.mustBeLoggedIn().sub,
			conferenceId: args.conferenceId
		})
	})
});

mutationField('issueDocumentCodes', {
	description:
		"The codes printed on the pages of a person's application documents in the conference, one per page in the order given, for the holder themselves, their supervisors and participant care (FORBIDDEN for anybody else). Each carries where its page's alignment marks and fields are. `layouts` stand in for the stored ones in a test print of a layout being edited, for those who may edit it (FORBIDDEN otherwise). It writes nothing, so it publishes nothing.",
	type: [SignedCode],
	args: {
		conferenceId: 'ID',
		userId: { type: 'ID', description: "The holder's user id." },
		pages: [PrintedPageInput],
		layouts: {
			type: 'JSON',
			nullable: true,
			description: 'A test print: the layouts being edited.'
		}
	},
	resolve: async ({ args: sent, context: ctx }) => {
		const args = validated({ args: sent, whole: documentCodesArgsSchema });
		const { conferenceId, userId, layouts } = args;
		const draft = layouts == null ? undefined : { layouts };
		await assertCanIssuePrintCodes({ ctx, conferenceId, userId, draft: draft !== undefined });
		const codes = await issuePrintCodes({ userId, conferenceId, pages: args.pages, draft });
		return codes.map((code) => ({ code }));
	}
});

queryField('signedCodeKeys', {
	description:
		'The public keys signed codes are checked against, so a scanner checks them without asking the server and anybody can check a certificate. Open to anybody.',
	type: [SignedCodeKey],
	resolve: async () => [...(await signedCodeKeys())].map(([kid, publicKey]) => ({ kid, publicKey }))
});
