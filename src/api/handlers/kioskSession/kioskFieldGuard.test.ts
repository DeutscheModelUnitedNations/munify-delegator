import { parse } from 'graphql';
import { describe, expect, test } from 'vitest';
import { fieldsRefusedInKiosk, rootFieldsOf } from './kioskFieldGuard';

const fieldsOf = (source: string, operationName?: string) =>
	rootFieldsOf({ document: parse(source), operationName });

describe('rootFieldsOf', () => {
	test('lists the root fields of the operation', () => {
		expect(fieldsOf('{ myDocumentSituation { unlocked } user(id: "u") { id } }')).toEqual([
			'myDocumentSituation',
			'user'
		]);
	});

	test('looks through fragments at the root', () => {
		const source = `
			query Q { ...Root ... on Query { chats { id } } }
			fragment Root on Query { teamMembers { id } }
		`;
		expect(fieldsOf(source, 'Q').sort()).toEqual(['chats', 'teamMembers']);
	});

	test('reads only the operation asked for', () => {
		const source = 'query A { user(id: "u") { id } } query B { chats { id } }';
		expect(fieldsOf(source, 'A')).toEqual(['user']);
	});

	test('does not loop on a fragment spreading itself', () => {
		const source = 'query Q { ...F } fragment F on Query { ...F user(id: "u") { id } }';
		expect(fieldsOf(source, 'Q')).toEqual(['user']);
	});
});

describe('fieldsRefusedInKiosk', () => {
	test('lets the documents flow through', () => {
		expect(
			fieldsRefusedInKiosk([
				'myDocumentSituation',
				'conferenceDocuments',
				'conferenceParticipants',
				'signDocument',
				'saveDocumentProgress',
				'issueGuardianSheet',
				'kioskDevice',
				'kioskHeartbeat'
			])
		).toEqual([]);
	});

	test('refuses everything else of the account and of the team', () => {
		expect(
			fieldsRefusedInKiosk([
				'chats',
				'updateUser',
				'resetMyDocuments',
				'reportPostalSent',
				'startKioskSession',
				'endKioskSession',
				'startImpersonation'
			])
		).toEqual([
			'chats',
			'updateUser',
			'resetMyDocuments',
			'reportPostalSent',
			'startKioskSession',
			'endKioskSession',
			'startImpersonation'
		]);
	});
});
