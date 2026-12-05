import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
	accessCardId: 'card' as string | null,
	/** Whether the person has a part in the conference, and a row about it. */
	found: true,
	hasRow: true,
	/** The session looked up in; none the conference has not. */
	session: { mode: 'BADGE', endedAt: null as Date | null } as
		{ mode: string; endedAt: Date | null } | undefined,
	/** The status of the person's one document; none when the conference published none. */
	document: 'COMPLETE' as string | undefined,
	/** The participants the documents' statuses were asked for. */
	askedFor: [] as (readonly string[] | undefined)[]
}));

vi.mock('#api/handlers/documentSignature/documentStatusService', async () => {
	const { documentsStatusOf } = await import('#lib/documents/status');
	const { asDocumentStatus } = await import('#lib/components/documents/labels');
	return {
		documentStatusesOf: async ({ participantIds }: { participantIds?: readonly string[] }) => {
			state.askedFor.push(participantIds);
			const document = state.document;
			return document === undefined
				? []
				: (participantIds ?? []).map((participantId) => ({
						participantId,
						documentId: 'terms',
						status: asDocumentStatus(document)
					}));
		},
		summaryByParticipant: (entries: { participantId: string; status: string }[]) =>
			new Map(
				entries.map(({ participantId, status }) => [
					participantId,
					documentsStatusOf([asDocumentStatus(status)])
				])
			)
	};
});

vi.mock('#api/db/db', () => ({
	db: {
		query: {
			user: {
				findFirst: async () =>
					state.found
						? {
								id: 'ada',
								givenName: 'Ada',
								familyName: 'Lovelace',
								birthday: null,
								delegationMemberships: [],
								singleParticipant: [{ assignedRole: null }],
								conferenceSupervisor: [],
								teamMember: [],
								waitingListEntry: []
							}
						: undefined
			},
			conferenceParticipant: {
				findFirst: async () =>
					state.hasRow
						? {
								id: 'participant',
								accessCardId: state.accessCardId,
								didAttend: false,
								paymentStatus: 'DONE'
							}
						: undefined
			},
			attendanceSession: {
				findFirst: async () => state.session && { ...state.session, surveyOptions: [] }
			},
			attendanceEntry: { findFirst: async () => undefined }
		}
	}
}));

const { lookupScan } = await import('./scanLookupService');

const lookup = (sessionId?: string) =>
	lookupScan({ conferenceId: 'conference', code: 'ada', sessionId });

beforeEach(() => {
	Object.assign(state, {
		accessCardId: 'card',
		found: true,
		hasRow: true,
		session: { mode: 'BADGE', endedAt: null },
		document: 'COMPLETE',
		askedFor: []
	});
});

describe('lookupScan', () => {
	it('tells the card where a running session hands cards out', async () => {
		expect(await lookup('session')).toMatchObject({
			found: true,
			accessCardId: 'card',
			checkPassed: true
		});
	});

	it('tells no card without a session', async () => {
		expect((await lookup()).accessCardId).toBeNull();
	});

	it.each([
		['a session that hands out none', { mode: 'CHECK', endedAt: null }],
		['a session that ended', { mode: 'BADGE', endedAt: new Date() }],
		['a session of another conference', undefined]
	])('tells no card in %s', async (_name, session) => {
		state.session = session;
		expect((await lookup('session')).accessCardId).toBeNull();
	});

	it('tells no card the person does not carry', async () => {
		state.accessCardId = null;
		expect((await lookup('session')).accessCardId).toBeNull();
	});

	it('tells no card of a person without a participant row', async () => {
		state.hasRow = false;
		expect((await lookup('session')).accessCardId).toBeNull();
	});

	it('finds nothing for somebody with no part in the conference', async () => {
		state.found = false;
		expect(await lookup('session')).toMatchObject({ found: false, accessCardId: null });
	});

	it('asks for the documents of the scanned person only and passes them when complete', async () => {
		expect(await lookup('session')).toMatchObject({ documentsStatus: 'COMPLETE', issues: [] });
		expect(state.askedFor).toEqual([['participant']]);
	});

	it.each(['OPEN', 'AWAITING_GUARDIAN', 'IN_REVIEW', 'PROBLEM'])(
		'finds documents that are %s open',
		async (document) => {
			state.document = document;
			expect(await lookup('session')).toMatchObject({
				documentsStatus: document,
				issues: ['documentsOpen'],
				checkPassed: false,
				mayRecordAnyway: true
			});
		}
	);

	it('checks no documents where the conference published none', async () => {
		state.document = undefined;
		expect(await lookup('session')).toMatchObject({ documentsStatus: null, issues: [] });
	});

	it('checks no documents of a person without a participant row', async () => {
		state.hasRow = false;
		const found = await lookup('session');
		expect(found.documentsStatus).toBeNull();
		expect(state.askedFor).toEqual([]);
	});
});
