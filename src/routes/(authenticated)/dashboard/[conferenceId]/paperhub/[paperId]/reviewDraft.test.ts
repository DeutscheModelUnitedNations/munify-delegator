import { describe, expect, it } from 'vitest';
import {
	changedElsewhere,
	draftBannerFacts,
	draftNotice,
	draftSnapshotToSave,
	draftStillStored,
	editorSnapshot,
	legacyBrowserDraft,
	noReviewOf,
	showDraftBanner,
	startingVerdict,
	staleDraftWarning,
	verdictComplete
} from './reviewDraft';

const created = '2026-11-18T09:00:00.000Z';
const updated = '2026-11-18T10:30:00.000Z';

describe('draftNotice', () => {
	it('names the assistant as the author of its draft', () => {
		const lines = draftNotice({
			origin: 'MCP',
			lastEditedVia: 'MCP',
			createdAt: created,
			updatedAt: created
		});
		expect(lines).toHaveLength(1);
		expect(lines[0]).toMatch(/KI-Assistent|AI assistant/);
	});

	it('adds when the reviewer changed an assistant’s draft', () => {
		const lines = draftNotice({
			origin: 'MCP',
			lastEditedVia: 'UI',
			createdAt: created,
			updatedAt: updated
		});
		expect(lines).toHaveLength(2);
	});

	it('speaks of the reviewer’s own draft', () => {
		const lines = draftNotice({
			origin: 'UI',
			lastEditedVia: 'UI',
			createdAt: created,
			updatedAt: updated
		});
		expect(lines).toHaveLength(1);
		expect(lines[0]).not.toMatch(/KI-Assistent|AI assistant/);
	});
});

describe('staleDraftWarning', () => {
	it('warns only about a draft for an older version', () => {
		expect(staleDraftWarning({ draftVersion: 2, currentVersion: 2 })).toBeUndefined();
		const warning = staleDraftWarning({ draftVersion: 1, currentVersion: 3 });
		expect(warning).toContain('1');
		expect(warning).toContain('3');
	});
});

describe('draftStillStored', () => {
	const assistants = new Date(created).getTime();
	const editors = new Date(updated).getTime();

	it('shows a stored draft while none went', () => {
		expect(draftStillStored({ storedUpdatedAt: assistants, goneUpdatedAt: undefined })).toBe(true);
		expect(draftStillStored({ storedUpdatedAt: undefined, goneUpdatedAt: undefined })).toBe(false);
	});

	it('hides the draft the editor discarded', () => {
		expect(draftStillStored({ storedUpdatedAt: editors, goneUpdatedAt: editors })).toBe(false);
	});

	// #597: the editor saved over an assistant's draft and discarded it; the live result had not
	// caught up with that save. Shown as still there, the assistant's draft counted as changed
	// elsewhere and paused saving what the reviewer typed afterwards.
	it('hides an earlier revision a live result still shows after the discard', () => {
		expect(draftStillStored({ storedUpdatedAt: assistants, goneUpdatedAt: editors })).toBe(false);
	});

	it('shows a draft written after the discard', () => {
		expect(draftStillStored({ storedUpdatedAt: editors + 1, goneUpdatedAt: editors })).toBe(true);
	});
});

describe('changedElsewhere', () => {
	it('notices an assistant writing the draft again', () => {
		const draft = { lastEditedVia: 'MCP' as const, updatedAt: updated };
		expect(changedElsewhere({ draft, knownUpdatedAt: new Date(created).getTime() })).toBe(true);
		expect(changedElsewhere({ draft, knownUpdatedAt: new Date(updated).getTime() })).toBe(false);
	});

	it('notices an assistant’s draft the editor knew nothing of', () => {
		const draft = { lastEditedVia: 'MCP' as const, updatedAt: updated };
		expect(changedElsewhere({ draft, knownUpdatedAt: undefined })).toBe(true);
	});

	it('ignores a live result that has not caught up with the editor’s own save', () => {
		const draft = { lastEditedVia: 'MCP' as const, updatedAt: created };
		expect(changedElsewhere({ draft, knownUpdatedAt: new Date(updated).getTime() })).toBe(false);
	});

	it('ignores the reviewer’s own saves and a missing draft', () => {
		expect(
			changedElsewhere({ draft: { lastEditedVia: 'UI', updatedAt: updated }, knownUpdatedAt: 0 })
		).toBe(false);
		expect(changedElsewhere({ draft: null, knownUpdatedAt: 0 })).toBe(false);
	});
});

describe('draftSnapshotToSave', () => {
	const text = {
		type: 'doc',
		content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Gut.' }] }]
	};

	it('saves text with a verdict once', () => {
		const first = draftSnapshotToSave({
			comments: text,
			status: 'ACCEPTED',
			savedSnapshot: undefined
		});
		expect(first?.status).toBe('ACCEPTED');
		expect(
			draftSnapshotToSave({ comments: text, status: 'ACCEPTED', savedSnapshot: first?.snapshot })
		).toBeUndefined();
		expect(
			draftSnapshotToSave({
				comments: text,
				status: 'CHANGES_REQUESTED',
				savedSnapshot: first?.snapshot
			})
		).toBeDefined();
	});

	it('saves neither an empty editor nor a status that is no verdict', () => {
		expect(
			draftSnapshotToSave({
				comments: { type: 'doc', content: [{ type: 'paragraph' }] },
				status: 'ACCEPTED',
				savedSnapshot: undefined
			})
		).toBeUndefined();
		expect(
			draftSnapshotToSave({ comments: text, status: 'SUBMITTED', savedSnapshot: undefined })
		).toBeUndefined();
	});

	it('keeps a reason picked for a review without feedback before its comment is written', () => {
		const empty = { type: 'doc', content: [{ type: 'paragraph' }] };
		const picked = draftSnapshotToSave({
			comments: empty,
			status: 'NOT_REVIEWED',
			noReview: { reason: 'WRONG_AGENDA_ITEM', duplicateOfPaperId: null },
			savedSnapshot: undefined
		});
		expect(picked?.noReview).toEqual({ reason: 'WRONG_AGENDA_ITEM', duplicateOfPaperId: null });
		// the verdict alone, without a reason, is still nothing to keep
		expect(
			draftSnapshotToSave({
				comments: empty,
				status: 'NOT_REVIEWED',
				noReview: { reason: null, duplicateOfPaperId: null },
				savedSnapshot: undefined
			})
		).toBeUndefined();
	});
});

describe('legacyBrowserDraft', () => {
	const comments = {
		type: 'doc',
		content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Alt.' }] }]
	};

	it('takes over a review kept the old way, with its verdict', () => {
		expect(
			legacyBrowserDraft(JSON.stringify({ comments, selectedStatus: 'ACCEPTED', savedAt: 1 }))
		).toEqual({ comments, status: 'ACCEPTED' });
		expect(
			legacyBrowserDraft(JSON.stringify({ comments, selectedStatus: 'SUBMITTED' }))?.status
		).toBeUndefined();
	});

	it('ignores nothing, broken JSON and empty text', () => {
		expect(legacyBrowserDraft(null)).toBeUndefined();
		expect(legacyBrowserDraft('{')).toBeUndefined();
		expect(
			legacyBrowserDraft(JSON.stringify({ comments: { type: 'doc', content: [] } }))
		).toBeUndefined();
	});
});

describe('startingVerdict', () => {
	it("keeps a recovered browser draft's verdict, behind the server draft's", () => {
		expect(startingVerdict({ stored: undefined, legacy: { status: 'ACCEPTED' } })).toBe('ACCEPTED');
		expect(
			startingVerdict({
				stored: { statusAfter: 'CHANGES_REQUESTED' },
				legacy: { status: 'ACCEPTED' }
			})
		).toBe('CHANGES_REQUESTED');
	});

	it('leaves the default to the editor without a verdict', () => {
		expect(startingVerdict({ stored: null, legacy: { status: undefined } })).toBeUndefined();
		expect(startingVerdict({ stored: null, legacy: undefined })).toBeUndefined();
	});
});

describe('draftBannerFacts', () => {
	const draft = {
		origin: 'MCP' as const,
		lastEditedVia: 'MCP' as const,
		createdAt: created,
		updatedAt: updated,
		statusAfter: 'ACCEPTED',
		paperVersion: 2
	};

	it('names the assistant, the suggested status and nothing stale for the latest version', () => {
		const facts = draftBannerFacts({ draft, currentVersion: 2 });
		expect(facts.source).toMatch(/KI-Assistent|AI assistant/);
		expect(facts.source).not.toMatch(/bearbeitet|edited/);
		expect(facts.verdict).toMatch(/Akzeptiert|Accepted/);
		expect(facts.stale).toBeUndefined();
	});

	it('says when the reviewer edited the assistant’s draft', () => {
		const facts = draftBannerFacts({ draft: { ...draft, lastEditedVia: 'UI' }, currentVersion: 2 });
		expect(facts.source).toMatch(/bearbeitet|edited/);
	});

	it('speaks of the reviewer’s own draft', () => {
		const facts = draftBannerFacts({
			draft: { ...draft, origin: 'UI', lastEditedVia: 'UI' },
			currentVersion: 2
		});
		expect(facts.source).toMatch(/Von dir|by you/);
	});

	it('names the changes requested verdict', () => {
		const facts = draftBannerFacts({
			draft: { ...draft, statusAfter: 'CHANGES_REQUESTED' },
			currentVersion: 2
		});
		expect(facts.verdict).toMatch(/Überarbeitungen|[Cc]hanges/);
	});

	it('suggests nothing for a status that is no verdict', () => {
		expect(
			draftBannerFacts({ draft: { ...draft, statusAfter: 'SUBMITTED' }, currentVersion: 2 }).verdict
		).toBeUndefined();
	});

	it('names the older version the draft was written for', () => {
		const facts = draftBannerFacts({ draft: { ...draft, paperVersion: 1 }, currentVersion: 3 });
		expect(facts.stale).toMatch(/1/);
	});
});

describe('showDraftBanner', () => {
	it('shows while a draft is stored and the review card is off screen', () => {
		expect(showDraftBanner({ hasDraft: true, reviewed: false, reviewCardVisible: false })).toBe(
			true
		);
	});

	it('hides once the review card is on screen', () => {
		expect(showDraftBanner({ hasDraft: true, reviewed: false, reviewCardVisible: true })).toBe(
			false
		);
	});

	it('hides without a draft and after a review was sent', () => {
		expect(showDraftBanner({ hasDraft: false, reviewed: false, reviewCardVisible: false })).toBe(
			false
		);
		expect(showDraftBanner({ hasDraft: true, reviewed: true, reviewCardVisible: false })).toBe(
			false
		);
	});
});

describe('noReviewOf', () => {
	it('keeps the reason only for a review without feedback', () => {
		const noReview = { reason: 'NOT_REVIEWABLE' as const, duplicateOfPaperId: null };
		expect(noReviewOf({ status: 'NOT_REVIEWED', noReview })).toEqual(noReview);
		expect(noReviewOf({ status: 'ACCEPTED', noReview })).toEqual({
			reason: null,
			duplicateOfPaperId: null
		});
	});

	it('keeps the duplicate only for the duplicate reason', () => {
		expect(
			noReviewOf({
				status: 'NOT_REVIEWED',
				noReview: { reason: 'WRONG_AGENDA_ITEM', duplicateOfPaperId: 'p2' }
			})
		).toEqual({ reason: 'WRONG_AGENDA_ITEM', duplicateOfPaperId: null });
		expect(
			noReviewOf({
				status: 'NOT_REVIEWED',
				noReview: { reason: 'DUPLICATE', duplicateOfPaperId: 'p2' }
			})
		).toEqual({ reason: 'DUPLICATE', duplicateOfPaperId: 'p2' });
	});
});

describe('verdictComplete', () => {
	it('needs nothing more for the ordinary verdicts', () => {
		expect(verdictComplete({ status: 'ACCEPTED', noReview: undefined })).toBe(true);
	});

	it('needs a reason, and for a duplicate the paper that counts', () => {
		expect(verdictComplete({ status: 'NOT_REVIEWED', noReview: undefined })).toBe(false);
		expect(
			verdictComplete({
				status: 'NOT_REVIEWED',
				noReview: { reason: 'DUPLICATE', duplicateOfPaperId: null }
			})
		).toBe(false);
		expect(
			verdictComplete({
				status: 'NOT_REVIEWED',
				noReview: { reason: 'DUPLICATE', duplicateOfPaperId: 'p2' }
			})
		).toBe(true);
		expect(
			verdictComplete({
				status: 'NOT_REVIEWED',
				noReview: { reason: 'OTHER', duplicateOfPaperId: null }
			})
		).toBe(true);
	});
});

describe('editorSnapshot', () => {
	it('changes when the reason changes, so autosave stores it', () => {
		const comments = { type: 'doc', content: [] };
		const before = editorSnapshot({
			comments,
			status: 'NOT_REVIEWED',
			noReview: { reason: 'DUPLICATE', duplicateOfPaperId: null }
		});
		const after = editorSnapshot({
			comments,
			status: 'NOT_REVIEWED',
			noReview: { reason: 'OTHER', duplicateOfPaperId: null }
		});
		expect(before).not.toBe(after);
	});
});
