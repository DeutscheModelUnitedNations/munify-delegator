import { describe, expect, test } from 'vitest';
import { collectTables, shapeRow } from './collect';
import { createPseudonyms } from './pseudonyms';
import type { TableEntry, TableName } from './registry';
import type { ExportSubject } from './subject';

const pseudonyms = () =>
	createPseudonyms({ ownIds: new Set(['me']), label: (role, number) => `${role} ${number}` });

describe('shapeRow', () => {
	test('keeps, leaves out and pseudonymises as the columns say', () => {
		const row = {
			id: 'r1',
			comments: 'Gut gemacht',
			reviewerId: 'someone',
			authorId: 'me',
			secret: 'hash'
		};
		expect(
			shapeRow({
				row,
				columns: {
					id: 'keep',
					comments: 'keep',
					reviewerId: { pseudonym: 'reviewer' },
					authorId: { pseudonym: 'person' },
					secret: { omit: 'a secret' }
				},
				pseudonyms: pseudonyms()
			})
		).toEqual({ id: 'r1', comments: 'Gut gemacht', reviewerId: 'reviewer 1', authorId: 'me' });
	});
});

describe('collectTables', () => {
	test('collects the exported tables with rows, skips empty and excluded ones', async () => {
		const subject: ExportSubject = {
			userId: 'me',
			email: 'me@example.org',
			participantIds: [],
			delegationIds: [],
			delegationMemberIds: [],
			singleParticipantIds: [],
			supervisorIds: [],
			teamMemberIds: [],
			paperIds: [],
			paperVersionIds: [],
			paymentTransactionIds: [],
			chatIds: [],
			partyChatIds: [],
			scanDeliveryIds: [],
			fileIds: [],
			conferenceIds: [],
			ownIds: new Set(['me'])
		};
		const registry: Partial<Record<TableName, TableEntry>> = {
			user: {
				kind: 'export',
				title: () => 'Konto',
				columns: { id: 'keep', globalNotes: 'keep' },
				rows: async () => [{ id: 'me', globalNotes: 'Notiz', extra: 'nicht exportiert' }]
			},
			chat: { kind: 'export', title: () => 'Chats', columns: { id: 'keep' }, rows: async () => [] },
			nation: { kind: 'exclude', reason: 'reference data' }
		};
		const collected = await collectTables({
			registry,
			subject,
			pseudonyms: pseudonyms()
		});
		expect(collected).toEqual([
			{ table: 'user', title: 'Konto', rows: [{ id: 'me', globalNotes: 'Notiz' }] }
		]);
	});
});
