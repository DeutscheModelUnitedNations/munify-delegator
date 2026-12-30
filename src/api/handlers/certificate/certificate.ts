import { queryField, objectType } from '#api/rumble';
import { assertCanCountCertificates, assertCanGetCertificate } from './certificatePermissions';
import {
	certificatePublicKey,
	countCertificateHolders,
	issueCertificate
} from './certificateService';

/**
 * The public key the certificates issued as JWTs (before signed codes) are verified with. Only the
 * members of an RSA public key: a JWK type that also had the private members would be one export
 * away from publishing them.
 */
const JWK = objectType('JWK', {
	description:
		'The public RSA key the certificates issued as JWTs were signed with, as a JSON Web Key.',
	fields: {
		kty: { type: 'String', nullable: true, description: 'The key type, `RSA`.' },
		alg: { type: 'String', nullable: true, description: 'The signing algorithm, `RS256`.' },
		n: { type: 'String', nullable: true, description: 'The modulus, base64url.' },
		e: { type: 'String', nullable: true, description: 'The public exponent, base64url.' },
		use: { type: 'String', nullable: true, description: 'What the key is for, if stated.' }
	}
});

const Certificate = objectType('Certificate', {
	description: 'A signed participation certificate, or nulls while attendance is not recorded.',
	fields: {
		code: {
			type: 'String',
			nullable: true,
			description:
				'The certificate as a signed code (`#lib/signedCode/signedCode`), which the PDF shows as a QR code linking to its check.'
		},
		fullName: {
			type: 'String',
			nullable: true,
			description: "The holder's name as the certificate states it."
		},
		sessions: {
			type: ['String'],
			description:
				"The names of the conference's check-in occasions the holder was checked in at, in the order they started; the team can take one off the certificates."
		}
	}
});

queryField('certificateHoldersCount', {
	type: 'Int',
	description:
		'How many people of the conference get a participation certificate: those whose attendance is recorded. Participant care only.',
	args: { conferenceId: 'ID' },
	resolve: async ({ args, context: ctx }) => {
		await assertCanCountCertificates({ ctx, conferenceId: args.conferenceId });
		return countCertificateHolders(args.conferenceId);
	}
});

queryField('getCertificate', {
	description:
		'Issues a signed participation certificate, for the holder themselves, their supervisors and participant care (FORBIDDEN for anybody else). NOT_FOUND for somebody without a part in the conference. Only once attendance is recorded: an absent participant gets nulls rather than an error, so the UI can say "not yet available".',
	type: Certificate,
	args: { conferenceId: 'ID', userId: { type: 'ID', description: "The holder's user id." } },
	resolve: async ({ args, context: ctx }) => {
		await assertCanGetCertificate({ ctx, conferenceId: args.conferenceId, userId: args.userId });
		return issueCertificate(args);
	}
});

queryField('getCertificateJWTPublicKeyObject', {
	description:
		'The public half of the key certificates issued as JWTs were signed with, which `/validateCertificate` still checks them against. New certificates are signed codes, checked against `signedCodeKeys`. Open to anybody.',
	type: JWK,
	resolve: () => certificatePublicKey()
});
