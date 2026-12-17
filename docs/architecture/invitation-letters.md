# Invitation letters

Some foreign schools and participants need an official invitation to the conference for their
visa. Participant care builds one on the person's card (**More actions → Invitation letter
(visa)**, `userCard/invitationLetter/`) and downloads it as a PDF. Nothing is stored: the letter
carries a signed code that states what it says.

## Who and what

- **Who issues**: `manageParticipants` (`invitationLetterPermissions.ts`). The caller signs: their
  name, their profile e-mail and their team role in the conference, if any.
- **Recipient**: any person with a part in the conference, teacher or student. The dialog
  (`invitationLetterOptions`) ticks the person and, for a supervisor, their supervised students,
  for a delegation member their co-delegates. The person's supervisors are offered unticked.
  Every person named must take part in the conference (NOT_FOUND otherwise), at most
  `MAX_LETTER_PEOPLE` (40) so the QR code stays readable.
- **Address**: the school's (default for supervisors with a school) or the person's own, written
  as `addressFacts` writes it.
- **Language**: German or English, the conference's language by default (`defaultLetterLocale`).
  The letter uses the formal "Sie": it goes to schools and embassies, not to the app's users.

## Content

`invitationLetterText.ts` words the letter from plain facts (`LetterFacts`), so it is tested
without a database. Everything conference specific is generated:

- dates and place, the long title;
- the expected number of participants: every seat on offer (`countOfferedSeats`), rounded down to
  tens; the age range from `participantMinAge`/`participantMaxAge`;
- up to four committees ("unter anderem" beyond) and up to four custom roles (press, court, …);
- each person's date of birth and role. A seat is named only once the assignment is released
  (`roleOf`); supervisors are always named as such.

The sender names DMUN e.V. at its address in the imprint of dmun.de (`ORGANISATION`): Birkenweg 1,
24235 Laboe. Update it there when the imprint changes. The footer says whose project the
conference is, without the register entry.

`invitationLetterTypst.ts` sets it as a DIN 5008 business letter in the corporate design
(`#lib/helpers/typstTemplate`, logo from `typstBrandingOf`): window envelope address field with
return line, sender column with place and date below it, subject, the people as a table, the
generated paragraphs. The last two paragraphs, the closing and the signature stand beside the QR
code in one block that never breaks, so a letter for a few people fits one page and a signature
never stands alone on the next.

## Verification

The QR code is a signed code of kind `invitationLetter` (`#lib/signedCode/signedCode`, claims in
`#lib/signedCode/invitationLetterClaim`): conference, dates, recipient, signer and everyone named
with their birthday as a day number. Like a certificate it never expires and names no participant
(`namesParticipant`), so scanners refuse it. `/id/<code>` sends it to the public
`/validateInvitationLetter/[code]`, which checks it against `signedCodeKeys` in the browser and
shows what it states. A forged or altered code shows as invalid.

## Tests

`invitationLetterText.test.ts`, `letterFacts.test.ts`, `invitationLetterTypst.test.ts` (compiles
with the real Typst, names in every script), `invitationLetterClaim.test.ts`, the signed code and
`/id` tests, and `e2e/authorization/invitation-letters.spec.ts` (fixture
`e2e/seed/invitationLetters.ts`).
