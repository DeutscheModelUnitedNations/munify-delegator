# Letters for participants

Participant care writes official letters about people of a conference, each for one person or a
group (`LETTER_KINDS`, `#lib/helpers/letterKinds`): an **invitation** for a visa, a **registration
confirmation** (mostly for scholarships) and an **exemption request** asking the school's head to
excuse students from class on the conference days. The code still calls the whole feature
"invitation letter" (`invitationLetter` handler, `/validateInvitationLetter`), since the
invitation came first.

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
- **Address**: the school's (default for supervisors with a school), the person's own, written as
  `addressFacts` writes it, or lines typed in the dialog (`CUSTOM`, `customAddress`, up to eight).
  `effectiveAddressSource` (`#lib/helpers/letterAddress`) decides for the dialog and the API alike.
- **Language**: German or English, the conference's language by default (`defaultLetterLocale`).
  The letter uses the formal "Sie": it goes to schools and embassies, not to the app's users.

## Kinds

All kinds share the layout, the people table, the editable text and the QR code. They differ in
subject, salutation, the sentence before the table and the generated text after it
(`invitationLetterText.ts`): a confirmation says it may be shown to scholarship providers; an
exemption request goes to "An die Schulleitung" at the recipient's school (`SCHOOL_HEAD`, whatever
address was picked), greets "Sehr geehrte Damen und Herren", asks to excuse the people for the
conference days and says what taking part teaches. Templates are kept per kind and language
(`letter_template`). The code states the kind in `d` (`letterKindClaim`); an invitation writes
none, so the codes issued before kinds existed still read as invitations.

## Content

`invitationLetterText.ts` words the letter from plain facts (`LetterFacts`), so it is tested
without a database. Everything conference specific is generated:

- dates and place, the long title;
- the expected number of participants: every seat on offer (`countOfferedSeats`), rounded down to
  tens; the age range from `participantMinAge`/`participantMaxAge`;
- up to four committees ("unter anderem" beyond) and up to four custom roles (press, court, …);
- each person's date of birth and role. A seat is named only once the assignment is released
  (`roleOf`); supervisors are always named as such. When nobody in the letter has a role, the
  table leaves out the role column.

**The team's own text.** The paragraphs after the people table can be written by the team, since
some foreign schools need set wording for their authorities. A conference keeps one template per
kind and language (`letter_template`, `setInvitationLetterTemplate`, `manageParticipants`);
the dialog starts from it, else from the generated text (`InvitationLetterOptions.texts`), and
`invitationLetterPdf` takes a text edited for one letter as `body`. A letter says `body`, else the
template, else the generated text. Texts are plain: paragraphs by blank lines, line breaks kept,
`{placeholders}` (`#lib/helpers/invitationLetterPlaceholders`) filled by `fillLetterBody`; an
unknown placeholder stays visible. Salutation, confirmation and the people table always come from
the data. The QR code vouches for the people, recipient, signer and date, not for the wording.

The sender names DMUN e.V. at its address in the imprint of dmun.de (`ORGANISATION`): Birkenweg 1,
24235 Laboe. The footer is DMUN's letterhead footer (`LETTERHEAD_FOOTER`: name, address, register,
tax number, bank account) beside DMUN's mark, whatever the conference's brand. Update both when the
association's data change.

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
