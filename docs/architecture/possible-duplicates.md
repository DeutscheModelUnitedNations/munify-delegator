# Possible duplicates

Somebody who got a care note can come back with a fresh account. The app pairs accounts that may
belong to one person, so participant care sees the old note, and decides each pair: one person
(`CONFIRMED`) or two (`DISMISSED`). Confirmed accounts count as one person wherever the team sees
someone: earlier participations, care-note warnings (sighting, user card, assignment board, singles
board, waiting list).

## Pieces

| Where                                                        | What                                                                                                 |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| `possible_duplicate` (`schema/users.ts`)                     | One row per pair (`userId` the smaller id): score, reasons, status, `inferred`, who decided and when |
| `handlers/possibleDuplicate/duplicateMatching.ts`            | Scoring two accounts, pure                                                                           |
| `handlers/possibleDuplicate/possibleDuplicateService.ts`     | Scans (one account, a whole conference), storing pairs, decisions, participations                    |
| `handlers/possibleDuplicate/sameLinks.ts`                    | Transitive links: what confirmations imply                                                           |
| `handlers/possibleDuplicate/possibleDuplicatePermissions.ts` | Who reads and decides pairs, who scans                                                               |
| `team/plausibility/PossibleDuplicates.svelte`                | The list on the plausibility page; the user card shows a badge                                       |
| `seed-dev/duplicateScenarios.ts`, `duplicates.ts`            | Seed scenarios                                                                                       |

## Matching

`duplicateMatching.ts` compares the cheap keys of two accounts and adds weights:

| Signal            | Weight | Notes                                                                                      |
| ----------------- | ------ | ------------------------------------------------------------------------------------------ |
| birthday          | 0.35   |                                                                                            |
| name              | 0.35   | given and family name each, Jaro-Winkler ≥ 0.9, also swapped; 0.2 when only close (≥ 0.86) |
| email             | 0.5    | the part a person picks (no tags, dots), at least 5 characters                             |
| phone             | 0.5    | normalised, numbers without a country code read in the person's country, else Germany      |
| emergency contact | 0.2    |                                                                                            |
| address           | 0.1    |                                                                                            |

A pair needs `DUPLICATE_THRESHOLD` (0.6). No signal reaches it alone: a shared phone may be a
parent's, a birthday is one in 365. Siblings (family name, address, parents' numbers) stay below;
the same person with a new address keeps name and birthday. Names are transliterated to Latin
letters first (`any-ascii`; `ae`/`oe`/`ue` folded), so neither script nor a missing umlaut key
decides.

## Scans

- **One account**, in the background after it was created or its profile changed
  (`scanUserForDuplicatesInBackground`); a failure is logged, never the request's problem.
- **A conference**, by participant care (`assertCanScanPossibleDuplicates`): everybody taking
  part, compared with the pool.
- The **pool** is who attended a conference that is over or has a care note: accounts without
  history have nothing to lose, and leaving them out keeps the personal data compared to what it
  is for.
- Storing: new pairs open; known pairs get the fresh score and reasons and keep their decision. An
  open pair the scan no longer finds is dropped, but only where the scan could have found it.

## Decisions and transitive links

`decidePossibleDuplicate` sets `CONFIRMED`, `DISMISSED` or back to `OPEN` (which forgets who
decided). Confirmations are transitive: if A is B and B is C, A is C. `reconcileLinks`
(`sameLinks.ts`) keeps the pairs in line with the decided confirmations: confirming pairs every
account of the person with every other one (pairs only the links made are `inferred`, score 0, no
reasons); reopening or dismissing takes back what only that pair implied. A confirmation that would
make one person of two accounts a dismissed pair says are two answers CONFLICT.

## Who sees what

- Pairs: participant care (`manageParticipants`) of a conference **either** account takes part in
  or waits for reads and decides it (`isCaredForUser` on either side); system admins too. Nobody
  deletes a pair.
- The **other** account (`userPermissions.ts`): while the pair is open or confirmed, its identity
  and care notes (the reason the pair is shown), never contact details; once dismissed only the
  identity, so the dismissal can still be undone.
- Participations of the other account are read without the registration rules (conference titles
  and dates are public), so the team sees where that account took part, not its registrations.
- AI assistants may decide pairs (`mcpTool`); names and notes reach them redacted.

## Seed scenarios

`duplicateScenarios.ts` describes each way a returning person's data can differ (new address, new
email, transliterated name, …) and each state a pair can be in, as small sets of accounts.
`duplicates.test.ts` holds every scenario to what the matcher really finds, so seeded pairs are
never hand-written guesses. `e2e/authorization/possible-duplicates.spec.ts` checks the rules.
