import { validated } from '#api/services/argSchemas';
import { mutationField, liveQueryField, objectType } from '#api/rumble';
import {
	assertCanCreateScannerAccess,
	assertCanDeleteScannerAccess,
	assertCanRenewScannerAccess,
	assertOwnScannerAccesses,
	canUseScanners
} from './scannerAccessPermissions';
import {
	createScannerAccess,
	deleteScannerAccess,
	renewScannerAccess,
	scannerAccessesOf,
	scannerNameSchema
} from './scannerAccessService';

const ScannerAccessRef = objectType('ScannerAccess', {
	description:
		"One of the caller's logins for their scanners. Its password is never answered again.",
	fields: {
		id: 'ID',
		name: 'String',
		username: 'String',
		lastUsedAt: { type: 'DateTime', nullable: true },
		expiresAt: {
			type: 'DateTime',
			description: 'From then on it delivers nothing until it is renewed.'
		}
	}
});

const NewScannerAccessRef = objectType('NewScannerAccess', {
	description: 'A login just made, with its password, which is shown this once.',
	fields: { id: 'ID', name: 'String', username: 'String', password: 'String' }
});

const MyScannersRef = objectType('MyScanners', {
	description: "The caller's scanners.",
	fields: {
		allowed: {
			type: 'Boolean',
			description:
				'Whether they manage the participants of some conference (project management and participant care), so a scanner of theirs could deliver.'
		},
		accesses: [ScannerAccessRef]
	}
});

liveQueryField(['scannerAccess', 'teamMember'])('myScanners', {
	description:
		"The caller's scanner logins, which scanners deliver postal registration scans with over WebDAV, into every conference whose participants they manage.",
	type: MyScannersRef,
	resolve: async ({ context: ctx }) => {
		const { userId } = assertOwnScannerAccesses(ctx);
		const [allowed, accesses] = await Promise.all([canUseScanners(ctx), scannerAccessesOf(userId)]);
		return { allowed, accesses };
	}
});

mutationField('createScannerAccess', {
	description:
		'Makes a scanner login of the caller, with a password answered this once. What a scanner delivers with it counts as theirs, and they are told when it cannot be matched. FORBIDDEN unless they manage the participants of some conference; CONFLICT once they have too many.',
	type: NewScannerAccessRef,
	args: { name: 'String' },
	resolve: async ({ args: sent, context: ctx }) => {
		const { name } = validated({ args: sent, each: { name: scannerNameSchema } });
		const { userId } = await assertCanCreateScannerAccess(ctx);
		return createScannerAccess({ userId, name });
	}
});

mutationField('renewScannerAccess', {
	description: "Lets one of the caller's scanner logins work for another half year.",
	type: 'Boolean',
	args: { id: 'ID' },
	resolve: async ({ args: { id }, context: ctx }) => {
		await assertCanRenewScannerAccess({ ctx, id });
		await renewScannerAccess(id);
		return true;
	}
});

mutationField('deleteScannerAccess', {
	description: "Removes one of the caller's scanner logins: the scanner delivers nothing more.",
	type: 'Boolean',
	args: { id: 'ID' },
	resolve: async ({ args: { id }, context: ctx }) => {
		await assertCanDeleteScannerAccess({ ctx, id });
		await deleteScannerAccess(id);
		return true;
	}
});
