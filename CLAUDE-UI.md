# UI Design Guide

Components and UI rules. Data fetching, forms and route params: see CLAUDE.md. Keep this file in
sync with `src/lib/components/` when adding, changing or deprecating components.

## Design Principles

Match existing patterns first; DaisyUI components and utilities over custom CSS; minimal, clear
hierarchy; Svelte 5 runes only; accessible by default (blind and low-vision participants attend).

## Accessibility

`e2e/accessibility/accessibility.spec.ts` runs axe-core (WCAG 2.2 A/AA, serious + critical) over the
public and participant pages, contrast in the high contrast variant, plus keyboard paths.

- **Dialogs** go through `Modal`, `Drawer`, `ActionModal` or bits-ui `Dialog`. A hand-rolled one
  gets `role="dialog"` (or `alertdialog`), `aria-modal="true"` and `{@attach modalFocus(close)}`
  (`#lib/helpers/modalFocus`: focus in, Tab trapped, Escape closes, focus returns to opener). One
  that stays mounted: `{@attach open ? modalFocus(close) : undefined}`. Unlabelled, it is named by
  its first heading. Backdrop button gets `tabindex="-1"`.
- **One `<main id="main-content" tabindex="-1">` per page** (skip link target), held by the layouts
  (`(authenticated)`, `docs`); pages outside them bring their own. Components never render `<main>`.
- **Icon-only controls take `aria-label`.** Tooltips (`data-tip`, `title`) are hover-only, so an
  icon carrying meaning (status, table header) repeats it as `<span class="sr-only">`. A button with
  visible text is named by that text, not an `aria-label` that doesn't contain it (voice control).
- **State is never colour alone**: `aria-pressed` on toggles, `aria-selected` on tabs, `aria-sort`
  on sortable headers (with a `<button>` inside). Looks disabled = real `disabled`, not just `btn-disabled`.
- **Clickable rows** keep table semantics: row `onclick` for the mouse, a real `<a href>` in a cell
  for everyone else (`PaperTable`); never `role="button"` on a `<tr>`. Lists open an entry from the
  whole row: `rowClick` / `CLICKABLE_ROW` (`#lib/helpers/rowClick`) skip the row's own controls and
  text selections; `PersonNameButton` is the name cell that opens the user card by keyboard.
- **`<dl>`**: each `<div>` holds exactly one `<dt>`/`<dd>` pair (an icon goes inside the `<dt>`).
- **High contrast** (`#lib/helpers/contrast`, footer `ContrastToggle`, or system "increase
  contrast") sets `data-contrast="more"`; `app.css` darkens semantic colours and lifts muted text.
  Opacity-muted text (`text-base-content/60`, `opacity-50`) is fine; don't hard-code colours around it.
- **Light/dark** (`#lib/helpers/theme`, `#lib/state/theme.svelte`, footer `ThemeSwitcher` cycling
  system → light → dark) always sets `data-theme` on `<html>` (`src/app.html` before first paint,
  `applyTheme` in the root layout after). Style dark with `dark:` or `[data-theme='dark']`, never
  `prefers-color-scheme`; code reads `currentTheme()`.
- **Every icon is `aria-hidden="true"`** (Phosphor glyphs are read out as stray characters, even in
  a button's name); `src/lib/icons.test.ts` fails on an empty `<i>` without it.
  `SquareButtonWithLoadingState` takes a required `label`.

## Component Library Overview

Components live in `src/lib/components/`: directories `camelCase`, files `PascalCase`
(`dataGrid/DataGrid.svelte`), as in munify-chase. Key directories: `calendar/`, `form/`
(superforms inputs), `dashboard/`, `dataGrid/`, `navMenu/`, `navigation/`, `tabs/`, `table/`,
`delegationStats/`, `infoGrid/`, `charts/echarts/`, `paperHub/`, `survey/`, `chat/`,
`announcement/`, `email/`, `scanner/`, `teamManagement/`, `userCard/`. Route-local components that
set a pattern are documented below too (Seat Planning, Assignment Board, Calendar Editor).

## Paper Status and Type Looks

`#lib/helpers/paperLooks.ts` is the one place a paper status or type gets its look:
`paperStatusLook(status)` / `paperTypeLook(type)` answer `label` (the `translatePaper…`
translations), `icon` (`enumIcons`), `badge`, `text`, `bg`, `onBg` and `chart` (hex for echarts);
`PAPER_STATUSES`, `SUBMITTED_PAPER_STATUSES` (without drafts), `PAPER_TYPES` give the order and
`countPaperStatuses(papers)` the counts. Never write a status colour, label or icon map again.

- **`PaperEnum.Status` / `PaperEnum.Type`** (`#lib/components/paper/paperEnum/`): the badges,
  `size` `xs`–`lg`; every status or type badge is one of them.
- **`PaperStatusBar`** (`#lib/components/paper/PaperStatusBar.svelte`): papers per status as one
  bar. Props `counts` (`countPaperStatuses`), `statuses` (default without drafts), `size`
  (`large` with icon and count per share, `thin` line), `legend` (`none` / `labels` / `counts`),
  `blur` (focus mode), `empty` (grey line when nothing to count), `tourAnchor`. Paper hub overview,
  supervisors' delegation stats, team statistics.

## DetailedPaperStats Component

`#lib/components/paperHub/DetailedPaperStats.svelte`: Paper Hub statistics. Props `allPapers`
(flat: `type`, `status`, `versions { reviews { id } }`) and `committeesWithPapers` (`name`,
`abbreviation`, `papers`). Shows totals, review-progress and acceptance-rate (accepted / non-draft)
gauges, papers by type, status by type (stacked), committee breakdown. Charts from
`#lib/components/charts/echarts/index`: `BarChart`, `MultiSeriesBarChart`, `GaugeChart`, `EChartsBase`.
Below it `PaperReviewTimeline.svelte` (prop `conferenceId`, fetches its own history fields) shows
each committee's papers week by week by status (`paperTimeline.ts` rebuilds the status from
versions and reviews' `statusAfter`).

**3D charts**: `#lib/components/charts/echarts/Bar3DChart.svelte` draws stacked 3D bars with
echarts-gl (WebGL), imported on mount so other pages do not load it; listed in Vite's
`optimizeDeps.include`, or the first chart re-optimizes and reloads the page. Props `data`
(`Bar3DChartData` from `bar3DOptions.ts`: `xLabels`, `yLabels`, axis names, `series` of
`{ name, color, data: { x, y, value }[] }`), `label` (the canvas's accessible name), `height`,
`fallback` snippet (no WebGL). The camera turns slowly unless `prefers-reduced-motion`. The canvas
says nothing to screen readers, so every 3D chart sits next to a table with the same figures, in
`#lib/components/charts/ChartDataTable.svelte` (collapsed under "Als Tabelle anzeigen"; `children` is
the table). The table keeps every dimension the chart shows (`RoleWishes.svelte`: granted per wish place;
`PaperReviewTimeline.svelte`: each committee per week plus the week's total). Use 3D only for
real three-dimensional data; flat breakdowns stay 2D.

## Paper Review Scrolling

`paperhub/[paperId]/PaperReviewSection.svelte` owns where a reviewer's page goes. Opening a paper
never jumps (only links ending in `#review`, as the assistant's draft links do). While a draft is
stored and the review card is off screen (`IntersectionObserver`, `showDraftBanner`),
`ReviewDraftBanner.svelte` floats at the bottom: source and time, suggested status, stale version
(`draftBannerFacts` in `reviewDraft.ts`); its button scrolls the card to the top and focuses the
editor once the glide ended (`scrollend`; ProseMirror scrolls on focus despite `preventScroll`). It sits in a zero-height `sticky bottom-4` wrapper right above the card, so it lines up with
the paper column and takes no space. After a review is sent, the page waits for the next-paper
lookup, shows `ReviewSentNotice.svelte` (its `focus()` picks the button or the message), then scrolls the card's top (success message, next-paper button) into view and focuses that
button, or the message without one; the piece-found modal keeps focus when it opens. Scrolling glides
unless `prefersReducedMotion` (then `instant`).

## Team Management Components

`src/lib/components/teamManagement/`:

- **`InviteTeamMembersModal`** (`bind:open`, `conferenceId`): two steps (enter emails, then review
  and assign roles). Parses comma/semicolon/newline lists, checks each address's status (existing
  user, new, pending invitation, already member), a role per invitee, warns on external domains.
- **`PendingInvitationsTable`** (`invitations`: `id`, `email`, `role`, `expiresAt`, `userExists`,
  `invitedBy`): email, role, account status, expiry (expired dimmed), inviter; copy link, resend,
  revoke.
- `TeamManagementPage` (`team/`) frames the members and invitations pages (tabs + invite button);
  it is a component, not a layout, because a route group would hide the pages from the breadcrumbs.

## Calendar Components

`src/lib/components/calendar/`:

- `CalendarDisplay`: `days`, `timezone` (IANA, default `'UTC'`). One day at a time, with day tabs; picks "today" in the conference timezone; track filter (`CalendarTrackFilter`, tabs like the days, on the right), opening on the first of `ownTrackIds` a day has
- `CalendarDayView`: `dayName`, `date`, `tracks`, `entries`, `filterTrackId`, `timezone`, `onEntryClick`. One day's hour grid with entries and the "now" marker
- `CalendarTimeMarker`: `date`, `startHour`, `endHour`, `hourHeight`, `timezone`. Red "now" line, on today only, positioned via `Intl.DateTimeFormat` in the conference timezone
- `CalendarEntryCard`: One entry as a coloured card: icon, name, time, room, track
- `CalendarEntryDrawer`: Slide-out details: place, map, site plan (opened by entry click)
- `ScheduleTimeline`: `timeline` (`timelineOf`), `onEntryClick`: what is on now and next, a line each; on the user card's program tab and in the dashboard's `NextEntries` (`[conferenceId]/sections/`), which leads with what is on (or the next start, with a countdown) and stands above the quick links while the conference is ACTIVE, below them in PREPARATION
- `createMinuteClock` (`minuteClock.svelte.ts`): the present, following along every minute

## Calendar Editor (team/calendar)

`team/calendar/` has three tabs: **Calendar** (the editor), **Days & tracks**, **Places**.

### CalendarEditor

`CalendarEditor.svelte` draws every day side by side, a column per track, on one time axis. It is
the **only** place entries are moved (no list, move or sort-order form).

Gestures: drag a card to move it in 15-min steps (sideways: track; another day column: day); drag
top/bottom edge to resize (≥ 15 min), left/right edge to span more tracks of its day (≥ 1);
click/drag empty space for a new entry (an hour from the click or the dragged range, sideways for
several tracks); click / Enter opens the entry form (Duplicate, Delete in its footer); on a focused
card arrows move 15 min / one track, Shift moves the end / right edge, Delete asks; Escape cancels a drag.

- An entry runs on a **run of consecutive tracks** (`calendarEntry.tracks`, join table
  `calendarEntryToCalendarTrack`; API takes `calendarTrackIds`), at least one. No "no track = all
  tracks": a new track picks up nothing; deleting a track deletes entries that ran on it alone. A
  moved entry keeps its width, squeezed where the target day has fewer tracks. The form's "Track …
  to …" selects set first and last track.
- **A track is the conference's, not a day's** (`calendarTrack.conferenceId`); the days it runs on
  are `calendarDayToCalendarTrack` (`calendarDay.tracks`). Copying/moving entries keeps tracks by
  id, never by name. `setCalendarTrackOnDay` (off) takes that day's entries off it and deletes those
  left on none; deferred triggers refuse an entry on a track its day doesn't run. A track names its
  committees and roles (`calendarTrackToCommittee`, `calendarTrackToConferenceRole`); the
  dashboard's next entries (`entriesForSeat`, `seatOf`) follows them. Only an imported day file names
  tracks by name: import reuses the conference's track of that name (names are unique).

### Structure

- `calendarGrid.ts`: pure geometry/drag maths: snapping, `dragSpan`, `createSpan`, column grid, drop target, overlaps, lanes, `keyAction`
- `calendarEditor.svelte.ts`: State: drag in progress, optimistic saves in a `SvelteMap` over the live data, undo toast, rollback with the server's message
- `CalendarEditor.svelte`: pointer handling (one `pointerdown` on the grid; the pointer stays captured so a card can change column mid-drag), layout
- `EditorEntryCard.svelte`: One card and its resize edges
- `EntryFormModal.svelte`: Entry details: day, track, times + duration chips, colour, icon presets, place, room
- `DaysTracksTab`, `TrackMatrix`, `DayFormModal`, `TrackRowFormModal` (.svelte): Matrix: days as columns, tracks as rows, a checkbox per cell; select/deselect all; plus button (track on every day, for picked committees/roles); drag a row's grip to reorder

### Rules

- **Day order comes from the date**; days have no sort order; the day form sends only name and date
  (`dayFields`). Tracks are ordered with the arrows (`trackOrderChanges` renumbers).
- **Times are wall-clock minutes stored as UTC**, written back with `dateAtMinutes`; a drag ends at
  23:45 at the latest.
- **The hour range follows the saved entries, not the drag** (grid doesn't shift under the pointer),
  with an hour of room; "Whole day" shows 00:00–24:00.
- **Unit tests run Svelte's server build**, where a `$derived` is computed once: read derived state
  after the last change; leave the live overlay to `e2e/calendar/`.

## RoleFlag Component

`#lib/components/RoleFlag.svelte`: a nation's flag or a non-state actor's icon (via `Flag`),
nothing without a role. `role` as selected (`assignedRole { kind icon nation { alpha2Code } }`),
optional `size` (default `xs`). For the name, narrow with `splitRole` (`#lib/helpers/conferenceRole`).

## FlowStep

`#lib/components/flowSteps/FlowStep.svelte`: a step of a flow down the page (the application form, the
postal registration), in an `<ol>`: open while worked on, folded to its `summary` once done, reopened by
`onEdit` (`editLabel`/`editIcon` where one only looks again). `setFlowInteraction` (before the first
`await`) lets opened steps scroll into view. Show steps with `{#if}`, not in an `{#each}`, whose removed
steps stay in the page.

Flows built on `shownSteps` (payment, documents) render each step through
`ShownFlowStep` (`shown`, `step`, `look`, the step's content as children; nothing while the step does
not show) and set the interaction context with `trackFlowStart()` (`onclickcapture={() =>
flow.start()}`). The documents' info, details and age steps keep their progress in
`documents/keptSteps.svelte.ts` (`createKeptSteps`). A minor's guardian sheet is four steps there:
issuing it (`GuardianSheetStep`, the names form; reopened until the sheet is posted to change
the names, which issues it again), where it goes (`GuardianAddressStep`; the address stays as the
step's note, `ShownFlowStep`'s `doneNote`, a snippet given the step; `DocumentStepNote`), the postal guide (`SheetGuide`) and posting it
(`GuardianPostStep`: download, "posted" report), then
`PostalArrival` in the last step until it arrived (a card with a status badge and `StageBar`, below
the `SignedList` card with the one merged PDF); supervisors report their students' sheets on the
same page (`StudentShipments`). A signed document's done step shows/hides the signed version with
its answers, read only, as its note (`DocumentStepNote` → `SignedDocumentView`). The steps' bodies are
`GuardianFlowStep` and `DocumentFlowStep` (fill, then sign). Only touched fields show their issues
(`createTouchedIssues`, shared with the team's `DocumentPreview`). Below the steps, `ResetDocuments` starts
everything over (confirm modal) until the person downloaded their guardian sheet; that first
download asks before (`GuardianSheetButton`'s `freezes`). The page remounts the flow after a reset. `DeadlineFigure` (`#lib/components/`) is a deadline in a `<dl>`
(payment, documents).

## Animated Guide

`#lib/components/postalGuide/`: the frame of an animated step-by-step guide (`PostalGuide`; the
postal documents' own guide went with the paper flow). The payment guide
(`dashboard/[conferenceId]/payment/PaymentHints`) is the one using it: `PostalGuide` takes `steps`,
`finale`, `doneTitle` and `closingWarning`; its scenes (`payment/scenes/`) share `Scene`, `Strike`,
`Check`, `ScreenSigns` and `Jam` from `postalGuide/scenes/`. Mandatory once per account
(`user.paymentGuideCompletedAt`), then skippable.

- `steps.ts`: the `GuideStep` type; a new step is an entry with a scene, texts and its line in the closing list.
- `guideProgress.svelte.ts`: when the next step opens; only frames actually shown count.
- `scenes/`: CSS-animated SVGs, each looping over `SCENE_MS` in the beats `Scene` describes (the mistake,
  the strike, the right way, back to the first picture). A loop's last picture is its first; check that
  when changing one. Reduced motion shows the right way, the pause button holds them. **No daisyUI
  class names in there** (`stack` makes children see-through).

## Kbd Component

`#lib/components/Kbd.svelte`: shortcut hint. `hotkey` (`"alt+a"`, `"shift+enter"`), `size`
(`'xs' | 'sm'`, default `'sm'`). On macOS shows `⌥ ⇧ ⌃ ↵`; elsewhere text; SSR-safe (text by default).

## Form Components (Critical)

Forms are superforms SPA forms submitting through a mutation (see "Forms" in CLAUDE.md). Build them
with **`mutationForm({ initial, validators, save, toastProgress })`**
(`#lib/components/form/mutationForm.ts`): validated on input, never reset, errors toasted,
`save(data)` once valid, generic progress toast unless `toastProgress: false`. Prefer it over
spelling out the superForm options.

### FormSection (long forms)

Long forms (profile, conference settings) group fields with `FormSection` (`title`, `icon`,
optional `description` on the left, fields on the right, groups separated by a rule, not boxed); lay
related fields side by side with a `grid` inside. `<FormSection title={m.address()} icon="house">`.

`FormImage`: image upload (drop zone, preview, replace, discard) into a `File` field;
`storedUrl` previews what the server holds.
`FormPdf`: the same for a PDF, previewing its first page small with its page count (pdf.js,
`#lib/helpers/pdfPages`); `hideLabel` where a card titles it (`TemplateCard`), `removable` for a
stored one; its drop zone takes the page's shape (portrait A4 until drawn), as wide as its container.
Both build on `createFileDrop({ form, name, storedUrl, accepts })` (`form/fileDrop.svelte.ts`: the
file proxy, drag state and drop handlers, the picked file's preview URL, discarding a pick, removing
and restoring the stored file); a new file upload field uses it too.

### FormFieldset (Required for Grouping)

Outside `FormSection` layouts, **always** wrap related inputs in `FormFieldset` (`title`, `icon`
snippet before the title). `plain` drops its frame and makes the title a small uppercase heading,
for groups that share one larger surface (a wide dialog in regions, divided by
`border-base-content/10` lines rather than boxed one by one).

### Available Form Components

Fields take `form`, `name`, `label` (plus as listed):

- `Form` (`form`, `showSubmitButton`, `action`): wrapper with submit button
- `FormTextInput`: `labelIcon` (snippet), `type`, `step`, `placeholder`
- `FormTextArea`, `FormCheckbox`, `FormDateTimeInput`; `FormSelect`: `options`
  (`{ value, label }[]`)
- `FormSubmitButton` (`form`, `disabled`, `loading`)
- `AddressRegionField`: `form`, `name`, `rules` (`addressRules(country)`), `disabled`; hidden where the country has no region
- `AddressFields`: `form`, `fields` (`ADDRESS_FIELDS`), `rules`, `disabled`; postal code/city/region per country
- `AddressSection`: `form`, `fields`, `rules`; `AddressFields` inside the "Address" `FormSection`
- `PersonNameFields`, `PersonalInformationFields`: `form`, `fields` (`PERSON_NAME_FIELDS`, `PERSONAL_INFORMATION_FIELDS`); bare fields, the caller lays them out
- `SchoolPicker`: `form`, `name` (`schoolName`), `idName` (`schoolId`), `label`, `description`, `disabled`

**`SchoolPicker`** is how every form asks for a school (applications, joining a delegation, waiting
list, supervisors), always the person's own. Binds both fields of `schoolChoiceSchema`
(`#lib/schemata/schoolChoice.ts`): typing searches `searchSchools` (≥ 2 chars, debounced) and clears
`schoolId` (a new name creates a school on save); a suggestion sets both; "Keine Schule angeben"
clears both (a school is always optional). A hint line says which. To change one later:
`SchoolChangeForm` (`current`, `save(choice)`, `onSaved`, `requireTaintedToSubmit`) in a `Modal` or
inline; `SchoolLine` (`#lib/components/userCard/sections/`) is the list row with that button;
`stages/Common/MySchool.svelte` is the caller's own on the dashboard (`setParticipantSchool` without `id`).

## DropdownMenu Component

Every menu that opens from a button ("⋮" by default, or a `trigger` snippet) is
`#lib/components/DropdownMenu.svelte`: a `<details>` that closes on a choice (any button or link in
it), a click elsewhere and Escape (stopped there, so a drawer around it stays), and renders its
entries only while open. Entries are `<li>`s of a daisyUI `menu`, or anything with `panel` (a
search field and list: the sighting's school filter). `disabled` shows a real disabled button. A
`trigger` snippet without visible text carries an `sr-only` name. In an editor toolbar's
`menu-horizontal` `<li>` it is the item itself (`triggerClass=""`, guide editor) or sits in a `<div>`
that is (`SnippetDropdown`). Never a hand-rolled `dropdown`: those stayed open on a click outside or
after a choice.

## Modal Component

`#lib/components/Modal.svelte`: closes on backdrop click (not with `keepOpenOnBackdrop`) or Escape, `role="dialog"` named by
`title` (or first heading), keeps and returns focus (`modalFocus`). Props: `open` (bindable),
`title`, `fullWidth` (90%), `wide` (`max-w-3xl`, for reading text), `wider` (`max-w-5xl`, column pickers), `children`, `action` (footer snippet), `closeButton` (a plain Close button when there is no `action`, for dialogs that only show something), `onclose`. With a form inside,
use `<Form {form} showSubmitButton={false}>` and submit from the `action` buttons.

Footer buttons go in `{#snippet action()}…{/snippet}` (Cancel `btn`, confirm `btn btn-primary`).

### ActionModal and ConfirmDeleteModal

For a confirmation (with or without a few fields) prefer these to a hand-built `Modal`. Both are
**always open**: render inside `{#if}` and close in `onClose` (cancel and backdrop call it).

- `ActionModal`: `title`, `confirmLabel`, `loading`, `onConfirm`, `onClose`, children; also
  `subtitle` (snippet), `confirmClass`, `confirmDisabled`, `bodyClass`, `boxClass`.
- `ConfirmDeleteModal`: `title`, `text`, `onConfirm` (async; it tracks its own loading), `onClose`.

### EmailPrompt (offering mails after an action)

No mutation sends mail. A team action that makes mails due offers them with
`#lib/components/email/`: `const emailPrompt = createEmailPrompt()`, then after the mutation
`void emailPrompt.offer({ conferenceId, kinds: ASSIGNMENT_KINDS })`, and render
`<EmailPrompt prompt={emailPrompt} />`. It opens only when something of those kinds is owed and the
caller may manage mails; "Later" leaves them on the e-mail page.

## Drawer Component

`#lib/components/Drawer.svelte`: slide-out panel (details, edit forms); focus-keeping dialog named
by `title` (or `category`), closes on Escape. Props: `open` (bindable), `category`, `title`,
`loading` (spinner), `width` (default `34rem`), `onClose`.

## SlidePanel Component

`#lib/components/SlidePanel.svelte`: base for animated edge panels (dataGrid `SideDrawer`,
`CalendarEntryDrawer`). A bits-ui `Dialog` with Svelte transitions (focus trap, Escape, overlay
click included); no swipe-to-dismiss. Put bits-ui `Dialog.Title` / `Dialog.Close` inside. Props:
`open` (bindable), `direction` (`'top' | 'right' | 'bottom'`, default `'right'`), `class` (max
width/height, rounding), `keepFocus` (don't move focus in on open), `children`.

## User Card

`#lib/components/userCard/` (`UserCardDrawer` as a panel, `team/user/[userId]` as a page):

- **`UserCardSidebar`** says who the person is, whichever tab is open: name, menu (`UserCardActions`), `SeatEmblem`
  (flag or icon with the committee; `seatEmblem.ts`), care notes, `OpenFormalities` (gone once all is done; the
  tab's icon is a green check then). On a wide card it is a side column that also holds `PersonFacts`:
  everything the person entered, the account included, what is looked up most first. A narrow card shows
  the facts as the tab `person` instead (`narrow` in `userCardTabs.ts`).
- **Tabs** (`userCardTabs.ts`, tested): registration & seat (one section each, the application on top while people
  apply, `isApplicationTime`, and the seat afterwards), formalities & access (payment, documents,
  on site; on site first from ACTIVE on), program & papers (the next entries, papers, surveys and the
  calendar), chat (`ChatTab`, for those answering participant care, `careChatTab`: the person's participant care chat with the widget picker, opened by the first message; never prefetched, it marks read), history, and login (`account`, last: `AccountTab` for whoever may manage the login,
  `fetchCanManageAccount`; never prefetched, it asks the identity provider; its log is
  `sections/AccountActionLog` in the history, for everyone holding `manageAccounts`, `canReadAccountLog`). There is no overview: the side column is it. The card opens on the tab with what is to do
  with the person (`openingUserCardTab`).
- **Look** (`ui/`): the side column is the only surface; nothing beside it is boxed. Every topic is a
  `Section` (icon, title, `subtitle`, `actions` beside the title, `status` below it; `columns` lays its children side by side, as many of three as
  fit), set off by a rule as `FormSection` does. `Row` (icon, small
  label, value, actions), `PersonRow` (the whole row opens the card), `StatusRow` and `Empty` start
  with an icon of the heading's width, so a column has one edge for icons and one for text, and what changes
  a row follows its label rather than standing at the far edge; what changes a list of persons stands below it. `tone` colors the icon; running text stays in
  the text color. The button that settles an open status is `btn-soft`; every other button is `btn-ghost`
  (`text-primary` with a label, faint until hovered where a list repeats it).
- **Data export** (`dataExport/`, system admins only, entry in `UserCardActions`):
  `PersonalDataExportModal` (language, start, `PersonalDataExportList` live with status badges from
  `exportStatus.ts` and the download) and `PersonalDataExportWatcher`, mounted by the menu after a
  request so the "ready" toast comes also once the modal is closed. `docs/architecture/data-export.md`.
- **Values are text, never disabled inputs.** `Fact` is an icon, a small label and the value in a
  `<dl>`: a click copies the value, `href` opens it. `matters` says an empty value is missing; pass `wholePerson` (`readsWholePerson`), since
  masked columns come back empty too. A form shows only while editing (`PersonForm`, in a dialog).
- **Statuses**: `formalitiesOf` / `isOpen` (`formalities.ts`) decide what is open, `PaymentStatusRow` →
  `StatusRow` shows the current one only: `StateMenu` (icon and name, `short` where the label is long) opens the others,
  and an open one has the button that settles it. An option's `detail` stands beside it in the menu (how
  full), `unlisted` states show but are never offered (no answer), `action` is one step below the states;
  survey answers are such a menu (`SurveyAnswerCard`, `surveyAnswerOptions.ts`), never an inline editor. Nothing that is settled or empty takes color or room; a number is
  text with a pencil, its field in the text's place and size (`EditableRow`).
- The panel is as wide as the app; `group-data-wide/card:min-[1700px]:` (set in the panel only, the page has
  the team menu beside it) adds a column on wide windows.
- No container queries around it: a `container-type` would trap the modals its sections open.

## Postal Components

`#lib/components/postal/`, on the user card's formalities tab: the person's stored scans as
`PostalScanList` (cards with a thumbnail, `ScanThumbnail`, labelled as a guardian sheet or by file
name, opened large in `ScanPreview` with where the fields are read laid over it, `ScanZones`: green
detected, warning colour not; deleted there), with `UploadScanButton`. The formalities tab has
payment (`PaymentStatusRow`), on site (`AccessPanel`: participation, certificate) and the cards
(`CardsPanel`: access card, NSA card; both with a confirmed place) side by side; below them, two
columns where they fit: the person's documents (`SignedDocuments`, one row each, mark and taking
back in the status's `StateMenu`), with their post below them (`PostalRecord`: shipment, document number,
scans) only where they go by post (`goesByPost`: a minor, unknown age, or anything posted, filed or
scanned already), and `AttendanceLog`. The sidebar's open formalities are the payment and the documents as one
(`formalitiesOf`).

`PostalShipmentBadge` shows where someone's documents are (`postalShipmentOf`: not sent, on their way
since, on their way for N days, arrived on), in the participants table, the user card and the
supervisors' list of their students' documents.

## BarcodeScanner Component

`#lib/components/scanner/BarcodeScanner.svelte`: camera scanning with device switching and manual
input fallback. Every code read or typed is checked against `acceptance` (`scanAcceptance.ts`,
signatures included) before it reaches `scannedCode`; refusals are toasted. `QuickScan` (command
palette camera) takes the same `acceptance`. Both open the camera through `scanner/camera.ts`
(full HD, continuous focus, a zoom slider and a light switch in `ScanViewfinder` where the camera
has them): the 640×480
browsers give unasked cannot read a signed code printed on paper. Camera errors are worded by
`cameraErrorMessage` there. Both read codes through `createCodeCamera` (`codeCamera.svelte.ts`):
it passes over the code read last until it left the picture, beeps and flashes green for a code
taken, sounds low and flashes red for one refused (`scanSounds.ts`, `ScanAlert` via
`ScanViewfinder`'s `flash`), and keeps the screen on (`wakeLock.ts`), so scanning one person after
the other needs no look at the screen. A new camera scanner uses it, not its own detection loop.

`ScanViewfinder` is at most `--scan-height` tall: 78dvh on a phone, 50dvh from `md` on (50dvh on a
phone too with `compact`).

- `scannedCode`: Bindable `string | null`: a bare signed code, or the user id as read/picked; `userIdOfCode` gives the user
- `acceptance`: `ScanAcceptance`: `conferenceId`, signed code `kinds` (`live`, `print`), `printedNametags` (unsigned 1D barcodes count)
- `persistKey`: localStorage key for the camera preference
- `barcodeFormats`: default `['qr_code', 'code_128']`
- `manualPlaceholder`, `scanPromptText`: Texts for the manual field and while scanning
- `cameraZIndex`: z-index class of the preview (default `'z-30'`)
- `extraControls`: Snippet between camera settings and input
- `takePage`: `(page: CameraPage) => Promise<string | undefined>`: the postal registration's "whole
  page" mode, a scanner the pages are slid under (`pageCamera.svelte.ts`, see "Camera" in
  `docs/architecture/postal-scans.md`). Given, the camera reads pages instead of codes and hands
  each on here, never to `scannedCode`; the answer is what a person has to look at, if anything.
  `ScanViewfinder` then shows the corner marks it sees (`AimMarks`, a dashed one where one is
  missing), the hint (`pageCameraHints.ts`, `ScanStatus`) instead of `scanPromptText`, green frame
  corners once the page lies right, a flash (`ScanAlert`: green for a page photographed, red for one a
  person has to look at; the camera never waits) and how many photos are still read. Tapping the
  picture focuses there.
- `onPageProblem`: `(message: string) => void`: a photo of `takePage`'s camera that came to no page
  (no readable code, one refused), to be listed
- `search` (default `true`): `false` leaves out the search box: the scanner is its camera alone
- `fill` + `fillBar`: while the camera runs it takes the whole screen (fixed, `z-[35]`, above the header
  and below drawers), `fillBar` above the picture (what was read, the way out); a phone over a stack
- `compact`: a camera at most half a phone's screen tall, leaving room for the search and the result
- `belowCamera` / `belowSearch`: snippets under the camera / right under the search box

Exposes `reset()` (clears the code, restarts camera or refocuses input), `stopCamera()` and
`signalProblem()` (sound and red flash for something wrong with the code taken last, e.g. attendance's
duplicates, failed saves, open points); call them via `bind:this`
after saving.

**Postal registration** (`team/postal-registration/`) is two tabs (`postalMode.ts`, the last one kept
in the browser, files first): **Seiten scannen** is `PageScanner.svelte` (`takePage` camera, full
screen below `md` with counts, **Fertig** and a problems sheet; the `CameraLog` kept in localStorage per
conference until **Neuer Stapel**); **Dateien** is `PaperBatch` (a button below `md`, the explanation in
a `<details>`, `FolderWatch` only where folders can be watched). Looking at one person is the user card.

## Dashboard Components

`#lib/components/dashboard/`:

- **`DashboardSection`**: `icon` (Phosphor name without `ph-`), `title`, `description`, `variant`
  (`"default" | "info"`, blue), `collapsible`, `defaultCollapsed`, `collapsed` (bindable),
  `headerAction` (snippet), `id` (anchor target), `tourAnchor` (`data-tour` for guided tours, see
  CLAUDE.md "User manual, help and tours").
- **`DashboardLinksGrid`**: the masonry the link cards sit in, up to three columns
  (`#lib/attachments/masonry`, usable on any CSS grid with `items-start`; `masonryPlacement` keeps
  the reading order where heights are nearly the same).
- **`DashboardLinkCard`**: title, description, and an `info` snippet for live details the card
  fetches itself (e.g. `MessagesLinkInfo`: unread chats). A link definition (`dashboardLinks.ts`,
  `teamDashboardLinks.ts`) sets `info` to a component receiving `conferenceId`;
  `DashboardLinkCards` and the quick links pass it on. Team members' cards sit without a section
  box, below `TeamWaiting` (`stages/TeamMember/`, from `#lib/data/teamWaiting.ts`) and the widgets.
- **`DashboardWidget`**: one widget of the team's overview. `icon`, `title`, `href` (resolved) +
  `linkLabel` for the arrow link, `size` (`large` spans both columns of the `lg:grid-cols-2` grid,
  `compact` one), `note` (e.g. `freshness(refreshedAt)` for statistics figures), `empty` (one line
  instead of the content: nothing to show is said in words, never zeros), `headerAction`, `testId`
  (`widget-<testId>`). **`WidgetMeter`**: label, "value / max · percent" and a native `progress`
  (`tone` primary/accent/secondary); value alone when `max` is 0.
- **Team overview widgets** (`stages/TeamMember/`): `teamWidgets.ts` is the registry (`widgetsFor`:
  stage → size, gated by the team routes a widget summarises, large first; `tilesShownByWidgets`
  hides `TeamWaiting` tiles a large widget repeats). `WidgetSlot` puts each widget behind its own
  `svelte:boundary` (skeleton, `LoadError`); the widgets mount in the browser only. Each widget in
  `widgets/` fetches its own data; decisions live in tested `.ts` beside them (`timeline.ts`,
  `readiness.ts`, `messages.ts`). A new widget: registry entry, component, `WidgetSlot` branch,
  manual table (`docs/*/user-manual/team/overview.md`), `e2e/dashboard/team-overview.spec.ts`.
- **`DashboardContentCard`**: `title`, `description`, children.
- **`ConferenceHeader`**: `title`, `longTitle`, `state`, `startDate`, `endDate`, `emblemDataURL`.
- **`StatusChecklist`**: progress bar, open steps first, done ones struck through. `steps`:
  `{ task, status, hint?, href? }` with status `DONE | PENDING | PROBLEM | NOT_YET_POSSIBLE`; an
  open step's `href` links where it is done (anchor via `DashboardSection` `id`). `legend={false}`
  drops the notes explaining open statuses.
- **Registration flow** (`routes/(authenticated)/registration/[conferenceId]/`): every page is in
  `RegistrationStepPage`: a way back, a stepper for the page's path (`registrationSteps.ts`;
  choosing the path on the dashboard is step 0), content in a `DashboardSection`. Applying itself
  happens on the dashboard: `dashboard/[conferenceId]/stages/Registration/` holds
  `RegistrationLanding`, the application form (`apply/`, `applyHref` for links into it) and the
  assistant (`AssistantModal/`); the old `registration/[conferenceId]/…` paths only redirect there.

## Country Information Components

`#lib/components/countryStats/` (see `docs/architecture/country-information.md`):

- **`CountryStats`**: globe, facts and figure cards of one country (alpha-3); `comparison`
  (`{ conferenceId, roleId }`) adds comparing countries below.
- **`CountryGlobe`** / **`CountryGlobeMap`**: MapLibre globe, the country filled, neighbours shaded,
  compact attribution, a recenter control; the map gets plain props only.
- **`CountryComparison`** (+ `CountryComparisonSection` in its own boundary): view switch, topic
  tabs, `CompareWithCountry` / `CompareInCommittee` / `CompareInWorld`. Each view keeps its
  pickers and loads its figures in a child (`CountryPairFigures`, `CommitteeRankingFigures`,
  `WorldStandingFigures`) inside a keyed `LoadingBoundary`.
- **`PositionStrip`**: neutral rank strip, lowest left, highest right, median in the middle.
- **`LoadingBoundary`**: a part that loads on its own — grey blocks while loading, `LoadError`
  with retry on failure. `key` (the arguments it loads with) starts a fresh boundary when they
  change: a boundary that has shown its content keeps it while new data loads, and Svelte holds
  back the whole update — the clicked tab included — until the data arrives.

## Notification Settings (`my-account/notifications/`)

The page is a matrix per conference (`NotificationConferenceGroup`, `NotificationRow`: a dash where
a channel does not exist, e.g. mail/Slack of `COMMITTEE_PAPERS`), then for who reviews papers
`AgendaItemFollows` (committees as `<details>`, own ones first and open; `AgendaItemFollowRow`:
follow toggle, channel checkboxes with test buttons, webhook `<select>`) and `WebhooksSection`
(`WebhookRow` with status badge from `webhookStatusOf`, `WebhookTestButton`, `WebhookFormModal`
for adding and changing, token never prefilled). Every switch saves right away and goes back when
saving failed.

## Announcement Components

`#lib/components/announcement/` (see "Announcements" in CLAUDE.md):

- **`AnnouncementCard`**: one announcement as readers see it. Edge colour, icon and badge follow
  `importance` (badge says it in words too); `read={false}` shows "New" and, with `onread`, a "mark
  as read" button. Long text folds until opened (never for urgent, or with `expanded`). Without
  `read` it is a preview (the editor). Parts: `AnnouncementBadges`, `AnnouncementAttachments`.
- **`AnnouncementFeed`**: with `limit` (dashboard) pinned + unread + newest and a link to the rest;
  without, all. Renders nothing when empty unless `showEmpty`.
- **`UrgentAnnouncementBar`**: header bar while an urgent one is unread.
- Fetch via `fetchAnnouncementFeed`, mark via `markAnnouncementsRead` (`#lib/api/announcements`),
  so feed and bar share one result and one read state.
- **Team list** (`team/announcement/+page.svelte`): rows drawn inline (see `rowView`), each a grid
  of fixed columns (`.announcement-grid`, `lg` and up, with a header row): title with icon-only
  badges (`RowBadge.tone`) and audience chips, state badge with icon (`STATE_LOOK`), short date
  (`rowCells.when`, until, edited), read count with bar (`rowCells.reach`), author, icon buttons.
  Short cells are `aria-hidden`; the full `rowFacts` sentences sit beside them as `sr-only` (and as
  `title`), keeping the `announcement-<fact>` test ids. The row edits on click (`onRowClick`
  skips its buttons and text selection), the title is the keyboard's button (`announcement-edit`).
  `splitActions`: publish in sight, the rest behind `announcement-more`. State chips (`STATE_ORDER`) once several states exist.
- **Editor** (`AnnouncementEditor`): `plain` fieldsets in two rows: content (with attachments)
  beside the preview (sticky on wide screens), then audience beside settings. Importance is a
  segmented radio group coloured like the card, toggles carry their hint beneath the label.
  The reach count (`AudienceCount`) fetches in an `$effect`, not
  `$derived(await …)`: awaited, it would hold back every change to the audience (chips included)
  until the server had counted. The old count stays, dimmed, while a new one loads.
  Audiences are added through one search (`AudienceSearch`, a combobox over `audienceSections`:
  groups, committees, roles, survey answers, team). An option a picked block always holds
  (`audienceCovers` in `#lib/helpers/announcements`, true at every stage) is `aria-disabled` with
  the reason; adding a wider block drops the narrower ones (`addAudience`) and says so.
  The search is multi-select: picked options stay, checked (`aria-selected`), and choosing one
  again takes it out; Backspace in the empty field takes out the last; "remove all" from two on.
  Order: search, chips, `SUGGESTED_AUDIENCES` not picked yet (one click, disabled when covered),
  then the reach count and hint as quiet `text-xs` lines below a divider.

## Guide Components

The preparation guide (`docs/plans/guide.md`) lives in `src/lib/components/guide/`:

- **`GuideReader`** — a reader's guide: sidebar (`GuideSidebarNav`, a `<details>` on phones),
  the open page (`GuidePageArticle` with previous/next, `GuideNeighbour`) and the table of contents
  (`GuideToc`, xl screens). Takes `hrefOf` for where an entry opens; `preview` passes `myGuide`'s
  preview args (the team's "view as" on the participant route).
- **`GuideContent` / `GuideNodes`** — renders a page's TipTap JSON for readers, one small
  component per node type in `nodes/` (a lookup, not one big `{#if}` chain); children come in as
  a snippet so the node components never import `GuideNodes` back. Videos (`GuideEmbed`) load
  only after a click.
- **`editor/GuideEditor`** — the WYSIWYG editor (TipTap, `guideExtensions.ts`; toolbar parts shared
  with `DocumentEditor`: `MarkButtons`, `BlockButtons`, `HistoryButtons` over `createEditorTools` in
  `#lib/components/paper/editor/menu/`): marks, headings
  2–4, lists, quotes, rules, links (`guide:<id>`, `file:<id>`), uploads as guide files, callouts (Phosphor icon via `IconPicker` + colour, `CalloutControls.svelte`),
  toggles, buttons, embeds, placeholders. Block attributes are changed through `promptDialog`.
- **`nodes/GuideDiscussionPoints`** — the reader-only `discussionPoints` node that
  `{{Diskussionspunkte}}` becomes, drawn as `DiscussionPointsBox`. Reader pages are parsed with
  `parseReaderDocument` (stored pages may not hold such nodes).
- **`ScopePicker`** — the four sharing modes as a 2×2 grid (series × year); shared modes are
  disabled without a series. `guideLabels.ts` names scopes and their badge colours.

The team's **guide workspace** (`team/guide/`) is one frame (`+layout.svelte`, a `boundaryKey`
frame like the assignment) with three tabs: **Structure** (the tree beside the open page),
**Visibility** and **Committees**. The layout holds the sidebar draft (`createOutlineDraft`,
context, saves itself 700 ms after the last change); every tab edits it through the pure functions
of `#lib/guide/outlineEditing` and reads `#lib/guide/workspace`.

- **`tree/GuideTree`** — sections, the committee template (`TreeTemplate`) and the topic overview
  (`TreeTopics`, readers picked in `TopicReadersModal`) as blocks (`outlineBlocks`), pages not
  in the guide below, `PublishChanges` (pages first, then the sidebar) at the bottom. Rows
  (`TreeRow`) and headings (`TreeHeading`) are native drag sources and targets (`createTreeDrag`
  → `dropInTree`); every move also has a keyboard way in the row's `TreeMenu` ("…", items as
  `TreeMenuItem`). Page state shows as `StateDot` (green published, orange changed, ring draft).
  No sticky or scrolling box around the tree: it would trap its dialogs and menus below the
  footer.
- **`page/[pageId]`** — the editor with the page's settings beside it (scope, an agenda item
  page's points for discussion in `DiscussionPointsSection`, saved at once; `GuideEntries`: where
  the draft lists the page, with label and audience, versions). The preview fills in the points.
- **`visibility/`** — reader groups as buttons (`aria-pressed`); the group's sidebar from the
  draft (`expandOutline` + `guideForReader`) beside the table of sections × groups
  (`visibilityRows`, icons from `visibilityCells.ts`, each with screen reader text); the topic
  overview's row opens `TopicReadersModal`.
- **`committees/`** — the template as a matrix (`committeeMatrix`): shared pages span the columns,
  missing committee/agenda item pages are created in place (`ensureGuidePageOf`).

## Document Components (`#lib/components/documents/`)

Application documents (`docs/plans/digital-documents.md`). Logic lives in `#lib/documents/`; the
components only show it.

- **`DocumentWorkspace`**: the editor shell shared by the documents tab of `team/postal-registration` and the admin's
  `dashboard/document-templates`. A sticky heading of two rows: the document (the title with a pen,
  `EditableTitle`; `header` wraps it with its state as badges, `DocumentStatusHeader`; then the
  save state, publish and the "⋮" menu) and the work on it (tabs Text / Preview, the shown one's
  tools, and for a signed document the guardians toggle: a short label, the full sentence and hint as tooltip and accessible name). Publish is the
  one strong button while there is something to publish and a quiet "Published" otherwise. No
  settings box: whom it asks follows from the fields. Autosave for draft and title (1.5 s
  after the last change; `changedSettings` sends only what changed; a status shows saving, saved
  or failed with retry, a failed state is not retried on its own; navigating away saves, a
  workspace dropped otherwise discards), content issues as a warning. Seeded once
  from `initial`; the final step (publish) comes in through `primaryAction`, whose `flush()` saves
  first, rarer ones (reset, delete) as `<li>` entries of `menuActions`, shown in a "⋮" menu (pass it
  only when it has entries).
- **`editor/DocumentEditor`**: the toolbar over the full width (handed to the caller as a snippet through `onToolbar`: `DocumentWorkspace` shows it in the second row of its sticky heading, after the Text/Preview switch), below it two columns at every width: the text on the left, the panel, fields,
  placeholders and references in a sticky column on the right; `preview` takes the whole width while
  `previewing`. TipTap (`createEditor`) with `documentExtensions.ts`: fields (atom
  chips, blocks or inside a sentence), info blocks (framed text under a condition), placeholders,
  document links; no sections (a part signed apart is its own document). The
  toolbar only formats. Fields (signed documents), placeholders and references are `InsertList`
  boxes under the panel (no frame; chip + description): a click inserts at the cursor (`run` refocuses, the
  selection survives the blur), a drag (`insertDrag.ts`, own MIME type) drops it where the drop
  cursor shows (`handleDrop` in `editorProps`). The column follows the selection: a selected field shows only its `FieldPanel` (× or Escape
  leaves it, as does a press outside toolbar, text and column: `deselect` moves the cursor to the
  nearest text); nothing selected shows the insert lists, under `InfoPanel` while the cursor is in an
  info block (its condition; remove the frame or the block with its text). A field inserted into a
  paragraph with text goes inside the sentence when its type can (`canBeInline`); the panel's
  toggle moves it in or out (`setFieldInline`). Inserting an info block over selected text frames
  it (`wrapIn`). A field's box in the text has
  its own delete button (node view `fieldView` in `documentExtensions.ts`), switched off for a required field;
  `keepRequiredFields` (`requiredFields.ts`) refuses any transaction removing one). The panel names the selected field (`PanelHeading`,
  `FieldPanel`) and groups its settings into titled parts (`PanelSection`: text, answer; the
  condition as the last, in the same look), set apart by space, no lines or frames; switches as
  settings rows (`PanelToggle`); conditions through `ConditionBuilder` (rules joined by all/any,
  `toRuleList`/`fromRuleList`; anything else read only). Whether a minor's guardians sign is the
  document's setting, not a field's: `DocumentWorkspace` shows its toggle at the end of the heading's
  second row for a signed document (`guardiansSetting`), saved with the title (`DocumentSettings.guardiansSign`).
  Sending the guardian sheet has the postal guide as a step (`postalGuide/`, `SheetGuide`;
  watched once, skippable after, `#lib/state/postalGuide`), before the step with the download. Sheet
  downloads go through `GuardianSheetButton` (rendered on download, toast on failure). TipTap writes unset attributes
  as null, `fromEditorJson` drops them before saving. The panel and `ConditionBuilder` edit their own copy (`fieldDraft.ts`): the editor
  only ever gets fields the schema accepts (otherwise the inputs are marked and a note says so), and
  the copy stays shown until the editor reports the write, so quick changes build on each other.
  Parts: `InsertList`, `PanelHeading`, `FieldPanel` (`ChoiceOptions`, `FieldBounds`),
  `ConditionRuleRow` (`YesNoSelect`, `FieldSelect`).
- **Fixed steps in the document list**: `DocumentList` shows the flow's steps (`step` on the entry)
  with their own icon (`documentIconOf`, `STEP_ICONS`) and a "Fester Schritt" badge; no settings,
  no delete, an untouched one shows no "unpublished" badge. `ConferenceDocumentDetail` puts what
  the step does (`stepDescription`) into `DocumentWorkspace`'s `intro` slot. `DocumentsManager`
  refuses an order `stepOrderIssue` rejects before saving it. The participant's `DocumentsFlow`
  renders `documentSteps(...).shown` in that order, each fixed step with its published intro.
- **`DocumentView`** / `DocumentNodes` / `DocumentFieldInput`: a document as the person filling it
  in sees it, with fields shown by `evaluate` (`showsIn`). One component per node kind
  (`DocumentFieldNode`, `DocumentInlineFieldNode`: a compact input in the line, label as its
  accessible name; `DocumentInfoNode`, `DocumentInlineNode`). Context (`documentView.ts`)
  carries facts, answers, issues, placeholder values (absent: names shown) and `onAnswer`. Used by
  `DocumentPreview` (team, nothing saved) and the participant flow.
- **`HoverRail`**: holds the `DocumentList` on both documents pages. Nothing picked (`pinned`): the
  list stays open at 24rem, `NoDocumentSelected` fills the rest. Otherwise a 3.5rem column that widens to 24rem while hovered or
  keyboard-focused (short open/close delays, width transition) and pushes the workspace aside; the
  snippet gets `collapsed`. Collapsed, `DocumentList` shows its narrow column (kind icon, a dot for
  an unpublished draft, `initialsOf` the title, the title as tooltip; pointer only, `aria-hidden`),
  the full list stays mounted but hidden so the keyboard reaches it and opens the rail.
- **`DocumentList`**: the list beside the workspace, the kind as the icon before the title, the
  other attributes as small badges with tooltips (an icon per part via `participationIcon`, condition
  via `conditionSummary`, guardians, version, signed),
  one `DocumentListItem` per document (`draftStateOf`, `listFactsOf`). With `onReorder` it is ordered by dragging
  or Alt+↑/↓ (`movedBefore`/`movedBy` in `#lib/documents/order`; the API's `reorderConferenceDocuments` /
  `reorderDocumentTemplates` write `sortOrder`, the order participants sign in), showing the new order until
  the live list arrives in it.
- **`PdfLink`**: the download link of a stored PDF (`rel="external"`, presigned), with label or
  icon only (`iconOnly`).
- **`SignaturePad`**: draws a signature with mouse, pen or finger (pointer events, `touch-none`),
  bound as strokes in pad units (`SIGNATURE_WIDTH` × `SIGNATURE_HEIGHT`), with undo and clear. The
  server builds the SVG from the numbers (`signatureSvg`); a browser never sends markup. Always
  next to the "I cannot draw" choice, which signs with the typed name alone.
- Labels for the closed lists (participation, kind, field type, status) and
  `answerLabel` (an answer as text, for reviews and the team) are in `labels.ts`, with
  `documentStatusBadge` (badge colour per status) and `asDocumentStatus` (a status read as text).
- **User card** (`userCard/sections/SignedDocuments.svelte`, in `FormalitiesTab`): one
  `SignedDocumentRow` per document: title and status, for participant care a `StateMenu` whose
  first option is the derived status (or, once marked, taking the mark off), then "in review" and
  "problem", and below them as its action "take signature back" (an `ActionModal`) or "signed on
  paper" (`PaperSignatureModal`: the document in a `DocumentView` to enter the paper's answers, plus
  the day). Options, icons and tones in `documentRowOptions.ts`. Under the title: signing day (and
  "on paper"), or when and why it was taken back while it is to sign again; the PDF and the answers
  (`SignatureAnswers`, loaded when opened, for every signature: the media consent is read there).
  For a minor, a line per guardian with a `StateMenu` per part of their lines (`GuardianReadingRow`;
  "not read" is shown, never offered). A document asking nobody shows only when the person holds a
  signature of it (the paper registration's record), its status read only. Below the rows, the
  current guardian sheet's names and download, then the post.
- **Statistics**: `team/stats/widgets/DocumentProgress.svelte`, a stacked bar per document and the
  signatures per day; hidden while nothing is published.
- **Participant flow** (`dashboard/[conferenceId]/documents/`): `DocumentsFlow` frames info,
  details and age (reusing the postal registration's steps and progress) and two steps per unsigned
  document (`documentSteps.ts`, `documentsToSign.ts`): `FillStep` (text and fields) and
  `SignOffStep` (`SignatureForm`); a signed document is one done step. Reference documents open from links in a `Drawer`.

## Points for Discussion (`#lib/components/discussionPoints/`)

An agenda item's points for discussion, one look everywhere:

- **`DiscussionPointsBox`** — the box that stands out: warning-toned frame with a thick start
  border, the `chats-circle` badge, heading and a numbered list in body colour (4.5:1). `compact`
  for narrow columns; `anchor` gives the heading the guide's TOC id. Renders nothing without
  points. Used by the guide reader, the paper page (authors, supervisors, reviewers) and the
  paper forms.
- **`AgendaItemDiscussionPoints`** — fetches one agenda item's points live and shows the box; for
  the paper forms, under the agenda item select.
- **`DiscussionPointsEditor`** — the list editor (`bind:points`): one auto-growing field per point,
  Enter starts the next, up/down/remove per point. Save through `withoutBlankPoints`. `bare` leaves
  out its legend and hint where the section has its own.

## Chat Components

`#lib/components/chat/` (see "Messages" in CLAUDE.md). Both messages pages
(`dashboard/[conferenceId]/messages`, `team/messages`) are a `ChatWorkspace` with their own list header.

- **`ChatWorkspace`**: list beside the open chat (taking turns on a phone). `chats` (`fetchChats`,
  `#lib/api/chats`), `selectedId`, `onSelect` (keep `?chat=` in the URL via `queryParameters`),
  snippets `listHeader`, `emptyList`, `listFooter`, `noSelection` (the pane while nothing is open).
  Its height is guessed from the window, or with `fill` taken from a flex parent (participant page:
  fixed-height page column). Surfaces, not frame lines: a `bg-base-200` list column, a faint ring,
  `border-base-content/10` dividers. The thread and composer keep to a `max-w-4xl` column.
- **Participant messages page**: compact header, `ChatStartPane` beside the list (delegation group,
  the group of their committee or custom role (`fetchChatGroups`, labelled through
  `groupLabelSource`, `chatGroups.ts`), team inboxes without single trusted persons, "new message",
  the role-not-name note) through
  `createChatOpener` (`chatOpener.svelte.ts`, shared with the picker). `ChatSettingsMenu` (gear in
  `ChatListHeader`'s `actions`) holds the unread-mail switch and the terms.
- **`ChatThread`**: fetches itself by `chatId`, marks read while on screen, messages by day,
  composer (Enter sends, Shift+Enter breaks) or why the caller can't write (`chat.writeRefusal`).
  Menu (`ChatThreadMenu`) blocks, reports and, in a group (`COMMITTEE`/`ROLE`), mutes for the
  caller (`muted`; the team in a group gets the mute only). In a group everybody's own messages stand
  on their side, the team writes by name, participants by role (`standsOnOwnSide`,
  `messageAuthor`). Reviewing a report: `ChatReviewBanner`, plus each open report (`reports`) as a
  note where it was filed (`placeReports`: above the next message, before its day's heading if
  filed on a quieter day, or closing the thread). `firstUnreadId` (`threadMessages.ts`), taken once on
  open: `ChatMessages` draws "new messages" above it and the thread opens there, until reopened.
  What one author writes within five minutes shares one bubble (`runsOf`; unread/reported lines
  break a run), author name inside at the top, last time at the bottom, full time on hover. The
  thread follows new messages only near the end or for the caller's own; otherwise
  "jump to new messages" appears. The composer keeps a draft per chat (module map) and takes focus
  on fine pointers.
  A message participant care hid (`hiddenMessages.ts`, `hiddenState`) reads as a dashed
  placeholder for the parties and, with text, reason and who hid it, in a dashed error frame for
  participant care. Reviewing a chat between participants (`canHideIn`), each participant's message
  carries an eye that opens `HideMessagesModal`.
- **Widgets** (`chat/widgets/`): `ChatBubble` renders `ChatWidgetCard` for a message with
  `widget` (frame, own boundary, one component per kind: `StatusWidget`, `PaymentWidget`, …;
  `ChatMessages` passes `widgetReader`: the participant row of a team chat and whether the reader
  is that participant, `live`). Parts: `WidgetAction` (link/button, an inert span when not live),
  `WidgetPrivate` (greyed field for readers without the right). The card has no frame: a `bg-primary/10` head with the icon on `bg-primary`, the body on `bg-base-200` (inner rows `bg-base-100`), `shadow-sm`. `PersonalStatusSteps` (`#lib/components/dashboard/`) is the status checklist shared
  with the dashboard's `ConferenceStatusWidget`. `ChatComposer` takes `widgets` (`ChatThread`
  passes it for the team in a team chat): a plus opens `ChatWidgetPicker` above the field, a
  `modalFocus` dialog with search (`matchesSearch`), the offered widgets, `WidgetParamPicker` for
  the one parameter, `WidgetReachWarning` (what the participant would not see, `chatWidgetReach`), the preview card as the sender may see it, and "Senden". The card has its own heading for the participant (`cardTitle`); the picker shows `title`.
- **Motion**: switching chats is a view transition (`chatViewTransition`, `data-chat-transition`,
  names `chat-list`/`chat-pane`, CSS in `app.css`): the pane cross-fades, on a phone list and
  thread slide. `ChatWorkspace` swaps `shownId` (bindable, for the page around) inside it. Bubbles
  fly in, the list reorders with `flip`, unread badges pop; Svelte transitions take
  `prefersReducedMotion` into account, CSS ones a reduced-motion query.
- **Report desk** (`team/messages/ReportDesk.svelte`, "Reports" in the team menu, participant
  care): three columns, taking turns when narrow. `ReportQueue` (a case per reported chat, longest
  waiting first: `reportCases`, `waitingSince`), the chat's read-only `ChatThread`, `ReportCaseFile`
  (everyone of the chat by name and role, delegation group members included, with earlier
  settled reports; suspension switch; `WriteToDelegateButton`; user card; the internal note settling
  all the chat's reports, `resolveChatReports`; "hide all messages" per person, `HideMessagesModal`).
  `SettledReports` keeps settled ones with notes and the messages hidden under them
  (`HiddenMessagesRecord`).
  Same surfaces as the messenger: one ringed frame, queue and case file as `bg-base-200` columns,
  queue rows like chat list rows, the case file scrolls with note and "settle" pinned below.
  Reviewing, the thread header shows no card buttons (the case file has them).
- **Corners follow the theme**: `rounded-box` (cards, panels, bubbles), `rounded-field` (small
  things); never `rounded-lg` / `rounded-xl` (DMUN's theme is near-square).
- **`NewChatDialog` / `NewChatPicker`**: one search over role, country, committee (`matchesSearch`:
  every word must match, "ger ga" works), chips per committee, team inboxes, the caller's group and
  delegation group on top. `mode="team"`: person first, then the inbox to write from.
- **`WriteToDelegateButton`**: `conferenceId`, `participantId`, optional `paperId`, `compact` (icon
  only, table rows), `label` (other wording, e.g. the payments page's "message the person paying");
  asks for inboxes on click.
- **`FilterChips`** (`#lib/components/FilterChips.svelte`, shared): "all" first, pressing the
  pressed chip lifts the filter; `options` (with `key`), `selected`, `onSelect`, `label`, `chip`
  snippet. `CommitteeChips` and the announcement state chips build on it.
- **Team messages**: one team-menu entry (`MessagesNavButton`, dot while unread) plus "Reports" for
  participant care (dot while one waits, `?view=reports`). System admins get participant care's
  inbox and both of every committee (`inboxesOf`), never the trusted persons'. Page and menu read
  `fetchTeamInboxes` + `teamInboxesOf`.
  `team/messages` is always the messenger (`InboxChats`, `fill`): every inbox's chats in one list,
  `InboxFilter` (only with several inboxes) narrows it in two rows: a segmented row of inbox kinds
  (`inboxGroups`: care, trusted persons, chairs, consultants, custom role support, groups; only with
  several kinds), then for a kind of several inboxes chips per committee / role / shared vs own;
  unread per segment and chip. Groups are a pseudo-inbox kind `GROUP` (`TeamInbox.group`, keys
  `GROUP:committee:<id>` / `GROUP:role:<id>`); the empty list and the "nothing open" pane offer
  "write in the group" (`team-open-group`) for the groups in view. While `groupChatsEnabled` is
  off, an open group says so above its messages (`ChatGroupClosedBanner`, team side only; the page
  passes `groupsClosed` down from its conference query, as a query inside the thread never
  resolved there); the page
  itself carries no banners (they crowd a phone).
  `?inbox=` holds an inbox key or a kind's `group:<KIND>` (`inboxFilter`). Each chat names its
  inbox (badge) unless one inbox is chosen, and the open chat's header too; a red
  banner links waiting reports, the bell in the list header links the notification settings.
- **Archive**: `ChatArchiveButton` (thread header, team side) toggles it; archived chats are hidden
  until `ArchiveToggle` in `InboxChats` (`?archive=1`) lists them after the open ones, marked
  (`listedChats`).
- **Small parts**: `ChatList` → `ChatListItem` → `ChatListBadges` (muted, archived, `listBadge`), `ChatMessages` → `ChatBubble`, `ChatThread` →
  `ChatThreadHeader`, picker → `PickerTeamOptions`, `PickerContactGroups`, `PickedContactInboxes`.
  Decisions live in tested helpers, not templates: `listBadge`, `kindHint` (`chatLabels.ts`),
  `unreadStateOf` (`threadMessages.ts`), `inboxChoice` (`inboxChoice.ts`).
- **`MessagingTermsModal`**: the terms (`messagingTerms`), loaded on open in a boundary with
  skeleton and `LoadError`; the composer opens it with `onAccepted` when the API asks for consent.
  `ChatSettingsMenu` shows them. `MessagingTermsChecklist`: a
  disclosure per section (`MessagingTermsSection`, title + summary on the button, `aria-expanded`);
  when agreeing, the first opens, "Understood" confirms and opens/focuses the next open one
  (`confirmSection`, `#lib/helpers/messagingTerms`), a progress bar counts, statement checkboxes stay
  disabled until all are confirmed.
- **Contact details warning**: `ChatComposer` holds back a draft that `findPersonalDetails`
  (`#lib/helpers/personalDetails`: phone numbers, emails, messenger links) flags and shows an inline
  `role="alert"` with "Send anyway"; editing the draft dismisses it. Client side only, a nudge.
- **`ChatAvatar`**: round flag or icon (`chatAvatar(chat)` / `contactAvatar(contact)`).
- **`chatLabels.ts`** names everything (`contactLabel` → `Germany · GA`, `inboxName`, `chatTitle`,
  `chatSubtitle`). Never build labels by hand; never show a participant's name to another participant.
- **`MessagesLinkInfo`**: the dashboard card's unread count.

## Survey Components

All take `conferenceTimezone`.

- **`SurveySection`** (`#lib/components/dashboard/`): `conferenceId`, `userId`. Fetches non-hidden, non-draft surveys itself; renders nothing without any;
  collapsible `DashboardSection` that auto-collapses when all are answered; when collapsed shows
  pinned selection cards for surveys with `showSelectionOnDashboard`.
- **`SurveyCard`** (`#lib/components/survey/`): `question` (`id`, `title`, `description`, `deadline`,
  `showSelectionOnDashboard`, `options`), `answer` (`{ option: { id, title } } | undefined`),
  `userId`. Deadline status, current answer badge, "Answer"/"Change answer"
  opens `SurveyAnswerModal`.
- **`SurveyAnswerModal`**: `open` (bindable), `question` (options with `upperLimit`,
  `countSurveyAnswers`), `currentAnswerOptionId`, `userId`. Radio option
  cards with capacity; locked after the deadline; runs its own `updateOneSurveyAnswer`.
- **`SurveyDeadline`** (`#lib/components/survey/`): `deadline`, `plain` (a muted line instead of
  badges). Open/closed (`deadlineState`) with the deadline in the conference timezone
  (`formatInTimezone`), plus the reader's own time when their timezone differs.
- **Team survey forms** (`team/survey/`): create (overview, `ActionModal`) and edit
  (`SurveyDetailsCard`) share `SurveyFields` on one `mutationForm` with `surveyFormSchema`
  (`surveyForm.ts`; the deadline is a `datetime-local` in the conference timezone, `surveyFields`
  converts it). `ShowSelectionToggle` (`surveyId`, `checked`, `compact`) is the dashboard-pin switch
  of the card and the details.

## Data Display

### DataGrid

`#lib/components/dataGrid/DataGrid.svelte`, the team pages' table: search; **filter builder**
(conditions and groups, AND / OR, one level); sort by up to five columns (shift-click adds);
**grouping** by up to three (collapsible, counts; dates by day/month/year, numbers in ranges);
show/move/resize columns (`alwaysVisible` column and actions pinned); pages; selection; export (CSV,
JSON, print; the selection, else every match). With `views`, **saved views** (personal or shared,
conference or global) in the database.

Props: `columns` (`GridColumn<Row>[]`, `dataGrid/gridColumn`), `source`, `rowId`, `base` (the
built-in view: sorting, filter, grouping, page size), `label`, `exportName`, `onRowClick`, `views`,
`urlPrefix` (several grids on a page), snippets `toolbar` (page controls, gets the grid state, e.g.
the participants' quick filters) and `actions` (row buttons, a column pinned right).

**Columns.** `type` (`text`, `number`, `date`, `enum`, `multiEnum`, `boolean`) decides operators
(`#lib/dataGrid/operators.ts`), sorting (enums in `options` order, empties last), grouping and
default text. `value` is the row's value; `text` / `cell` what shows (a component via
`cellOf({ component: BadgeCell, props })`, never HTML; cells in `dataGrid/cells/`); `exportValue`
where the export differs; `optionLabel` for enums. `defaultVisible: false`, `group` (menu heading),
`description`, `filterable` / `sortable` / `groupable: false`. A column with (nearly) one value per
row (names, contact details, ids, free text) is **always `groupable: false`** (a group and a DB
query per row; `#lib/dataGrid/tables/groupable.test.ts`); a view/URL grouping by one drops that
level (`applicableGrouping`, grid and API). A `multiEnum` with `sortByCount` sorts by how many
values a row holds (both engines).

**Conference-specific columns** (a column per committee): the shared metadata builds them from the
conference's lists (`teamMembersColumnsOf` in `#lib/dataGrid/tables/teamMembers`); the API source
answers them via `columnsIn(conferenceId)` (the engine reads `StatementInput.columns`), the page
builds the same from live queries. Ids never change (`committee:<id>`). Such columns name a
`visibilityGroup` key (`@teamFunctions`): the column panel shows it under **Spaltengruppen** as one
switch, `visibility[key]` decides for every member without an own entry, so a global view can show
columns that differ per conference. The MCP guard (`viewStateGuard.ts`) lists the keys it accepts.

**Team table functions** (`team/members/`): `functions` (badges, filter by function, sort by count)
and the `@teamFunctions` set: `trustedPerson`, `committee:<id>` (enum `CHAIR` /
`CHAIR_CONSULTANT` / `CONSULTANT`, cell `CommitteeFunctionCell` with two switches) and
`roleSupport:<id>`, each a `FunctionToggle` (`compact`) saving on its own, as the modal does. The
source's `changes` include the function ids, so sorting and filtering follow a switch.

**Sources:**

- `createLocalSource({ rows, columns })` (`dataGrid/dataSource`): rows the page holds (a parsed
  upload, the seat overview); `#lib/dataGrid/localEngine.ts` does it all in the browser.
- `createServerSource({ table, conferenceId, rowsFor, changes })`: the big team tables. The API
  engine (`dataTablePage`, `dataTableGroups`, CLAUDE.md "Data tables") answers row ids; `rowsFor`
  fetches those rows via the page's own live queries and answers a **reader**. Live results are
  tracked only when read synchronously in a `$derived`, never after an `await`, so `FlatGrid` /
  `GroupRows` await the request in one derived and call the reader in another (that is what follows
  live updates). Engine answers aren't live: `changes` (a live query of the table's rows read as a
  short text, count + newest) is re-sent as `GridRequest.revision` (the engine's ignored `revision`
  argument) so the cache doesn't answer with old ids; the team and waiting list pass one. Tables with
  own columns (`#lib/dataGrid/tables/…`) use `defineColumns`, which refuses a column the API knows
  and the page forgot.

**State.** `gridState.svelte.ts` (view state, search, page, selection); `gridUrl.svelte.ts` mirrors
it (`?view=`, `state=` only when changed, `q=`, `page=`) with a shallow `goto` once Svelte settled
(a navigation while rows load trips "Batch has scheduled effects"). Edits write only changed parts;
queries read an **applied** copy one task behind (`grid.applied`, `grid.query(path)`), else a panel
edit commits together with its fetch and the panel lags until rows arrive. Key each query's derived
on what it reads, never the whole state.

**Structure.** `DataGrid.svelte` only composes `toolbar/`, `filter/` (row, group, connective, value
input), `columns/`, `grouping/` (`GroupLevel` fetches a level's groups, `GroupRows` a group's page),
`table/` (frame, header cell with sort/filter/resize, row, cell, pager), `views/`. Pure logic in
`#lib/dataGrid/`, unit tested. `openSoleMatch` opens the one row a link's `?q=` finds.

### Other display components

- **`QrCode`**: `data`, `conferenceId`, optional `emblem`, `label`. Every QR code goes through it
  (on screen), `#lib/api/downloadQrPng` (PNG) or `#lib/api/pdfQr` (`drawQr`, vectors in PDFs), so
  all follow the conference's `qrCorporateDesign` (`qrStyle`). Printed codes are sized with
  `minQrSide` (`#lib/helpers/qrSize`: 0.45 mm modules) so phones read them.
- **Maps** (`#lib/components/map/`): MapLibre via `svelte-maplibre`, basemap from `mapStyle()`
  (OpenFreeMap Positron/Dark by colour scheme). `PlaceMap` (`lat`, `lng`, optional `name`, `class`
  sizing it) shows one place; import it lazily (`{#await import(…)}`), MapLibre is large.
  `patches/svelte-maplibre@*.patch` keeps a theme switch while a style still loads from throwing
  (removing a layer, switching the style again); `map/*.dom.svelte.test.ts` drive it with a fake map.
- **`CollapsibleCard`**: `icon`, `title`, `bind:expanded`, optional `badge` snippet at the header's end.
- **`LoadState`**: `<LoadState {loading} {error}>…</LoadState>`: spinner, error, or children; for
  state loaded by hand rather than an awaited `$derived`.
- **`DelegationStats`**: `delegationStats/GenericWidget.svelte`, DaisyUI stats:
  `content={[{ icon, title, value, desc? }]}`.
- **`InfoGrid`**: `infoGrid/Grid.svelte` + `Entry.svelte` (`title`, `icon`, `content` or children).

## Seat Planning (Matrix + Hints Sidebar)

`team/seat-planning/` is the reference for a large editable matrix with live optimistic writes and
a hints sidebar computed from the same state.

### Structure

- `seatPlanner.svelte.ts`: `createSeatPlanner(() => ({ committees, nonStateActors, assignments }))` (type `SeatPlanner`): derived seat state, optimistic updates, undo toast, lock lookups
- `SeatMatrix.svelte` / `SortableHeader.svelte`: Pinned table on the shared `Table` shell (`#lib/components/table/Table.svelte`: scroll container, zebra and size from table settings; `SortButton` is the shared sort header button); every column sortable (`sortSeatRows`), totals in `<tfoot>`. **Only the first column may be a `th`**: `table-pin-cols` pins every `th`
- `SeatMatrixRow.svelte` / `SeatCell.svelte`: One row per state, one toggle button per committee; locked cells show a lock with tooltip
- `SeatMatrixFilters.svelte` / `filters.ts`: Filters and sorting in the URL via `queryParameters` (shared with the sidebar)
- `HintsSidebar.svelte` + `hints/*`: One component per section. `RegionalBalanceHints` draws diverging seat bars per committee (`RegionalDeviationBars`) against a baseline set in `RegionalBaselineModal` (UN 193, HRC, ECOSOC, Security Council, manual)
- `CountryInfoPopover.svelte`: Native `popover="auto"`, `fixed` next to the clicked name so the scroll container can't clip it
- `sizeLimits.svelte.ts`: Per-browser settings in `localStorage`, loaded in an `$effect` (never during SSR)

Layout: matrix (`min-h-0 min-w-0 grow`) and an `<aside class="shrink-0 overflow-y-auto xl:w-80">`
in a `flex flex-col xl:flex-row` container.

### Rules

- **Logic in pure, unit-tested functions**: shared with the API in `src/lib/helpers/seatPlanning/`
  (`baselines.ts`, `unMembers.ts`), page-only beside it (`seatHints.ts`, `sortRows.ts`). Components
  only render results.
- **Optimistic writes**: pending changes in a `SvelteMap` overlaid on live results. The mutation
  returns the changed committee with its nations (cache updates without refetch; the publish reaches
  other open matrices). On error drop the pending entry and toast the server's message.
- **Set, don't toggle**: mutations take the target state (`enabled: true/false`) so concurrent clicks converge.
- **Undo**: success toasts carry the inverse mutation:
  `toast.success(msg, { action: { label: m.undo(), onClick } })`.
- **Sidebar → matrix**: hints pointing at rows set the shared URL filters, no own state.
- Hint alerts: `alert alert-warning alert-soft` rule violations, `alert-info alert-soft`
  suggestions, `alert-error alert-soft` hard limits.

## Committees Page (list + picked committee)

`team/committees/` is the reference for a list-and-detail page edited in place:

- `CommitteesManager` fetches once and splits: `CommitteeNav` (a framed box: header row with the
  count and the icon-only add button, then a divided daisyUI `menu`; per entry the abbreviation as
  a column, the name, nation/agenda item counts as small icons with an `sr-only` sentence, and a
  `badge-warning` counting agenda items without points; `menu-active` + `aria-current` on the
  picked one) beside
  `CommitteeDetail`, keyed by the committee id. The URL holds the pick (`?committee=`) and an agenda
  item to open (`?item=`); the command palette links there.
- Inline forms instead of edit modals: `CommitteeSettingsForm`, `AgendaItemPanel` (a
  `details.collapse`), `NewAgendaItemForm`. Each keeps a draft plus the stored values it started
  from (`base`): while draft equals base, live changes from elsewhere replace both; an edit in
  progress stays (`onStored` in `inlineDraft.ts`, also around the form's own save). Save sends only the changed fields (`committeeChanges`, `agendaItemChanges`) and
  is disabled until something changed; Discard resets to the stored values (both `SaveDiscardButtons`). Read-only readers get
  the same fields in a disabled `fieldset`, no buttons.
- Deleting (committee, agenda item) still confirms in a `Modal`.

## Assignment Board

`team/assignment/` is tabbed (Sichtung, Gewichtung, Einzelteilnehmende, Zuteilung, Abschluss), a
child route per tab; tabs and `DraftStatus` badge (pending changes, released or not) in `+layout.svelte`.

- `board.ts`: `fetchAssignmentBoard` / `fetchAssignmentRoles` (live), `boardState` (groups, seats, occupancy via `#lib/assignment`), `describeRole`
- `GroupCard.svelte`: Draggable group (delegation, split part, converted single): rating, flags, wish rank of its role, pending marker, split/unassign
- `RoleCard.svelte`: Drop zone for a nation/NSA/custom role: seats taken/total, its groups, free slots, over-capacity in red
- `SplitModal.svelte`: Splits a delegation by picking a part per member (radio grid, no drag and drop)
- `assignGroup.ts`: Plans a role for a group: whole delegations via `assignDelegation`, parts and converted singles via their unit
- `sighting/ApplicationCard.svelte`: One application: people, texts, wishes; `ReviewControls` rate, flag, disqualify, annotate
- `sighting/+page.svelte`, `DeckNav.svelte`: Deck is the backend's (`sightingDeck`: filtered, ordered, window around the card + totals + cards to step to); a card is read on its own; search and school filter ask the backend

- Drag and drop: `@thisux/sveltednd` (`draggable` with `dragData: { id: group.key }`, `droppable`
  containers `pool`, `role:<key>`). Each drop is one draft mutation; live queries bring the result
  back, no local copy of the draft.
- The library sets `touch-action: none` on draggables (fingers couldn't scroll). Draggable cards
  (`GroupCard`, `SingleCard`, members in `SplitPart`) add `pointer-coarse:touch-pan-y!` and a
  `DragGrip` (touch screens only) to start the drag from.
- **A page that awaits (`$derived(await …)`) must not read route params or URL state inside that
  derived**: a navigation (incl. the table's/sighting's own URL writes) hands fresh `params` and
  re-runs it from a pending batch's state, leaving the previous card. Pull the id into its own
  `$derived`, hold query inputs in `$state` and write them to the URL, and create
  `createTableState` / `queryParameters` before the first `await` (after it, SSR has no request URL).
- rumble rejects an empty `AND`: use `allOf`. The client cache answers unchanged variables, so a
  refetch after a save must change one (see `sightingDeck`'s `revision`).
- Cards keyed by live-data props pull keys into their own `$derived` before querying
  (`ApplicationCard`), or a rebuilt parent list re-runs their queries in a loop.
- Release: `finish/ReleaseDialog.svelte` (the finish tab's release card).
- `#lib/components/AssignmentPending.svelte`: what participants/supervisors see between registration
  end and release, instead of `ApplicationRejected`.
- School rule warnings: `SchoolRuleWarnings`, `SchoolRulesCard`, `SchoolRuleAlerts` (logic in
  `schoolRules.ts`; see "Schools" in CLAUDE.md).

## Badge Generator

Nametags and placards ("Länderschilder") print with the external generator at
`PUBLIC_BADGE_GENERATOR_URL` (default https://badges.dmun.de), from a CSV.
`#lib/components/BadgeGeneratorLinks.svelte` is the one hand-over: joined "CSV herunterladen" button,
generator link and hint. Props: `badges` (`() => Badge[] | Promise<Badge[]>`, built on click),
`filename` (no extension), `label`, `variant` (`'inline'` default, `'tile'` for downloads),
`showHint`. Rows come from `#lib/helpers/badgeCsv.ts` (`personBadge`, `placardBadges`, `badgeRow`),
which keeps the generator's rules: exact header, comma-separated UTF-8, a flag
(`countryAlpha2Code`) **or** an image (`alternativeImage`), never both.

## Navigation Components

## App Shell

Signed-in area (`routes/(authenticated)/`): **one** global navigation, a sticky top bar
(`AuthenticatedHeader.svelte`) in a centred `max-w-[1400px]` container shared with content. Two
levels: **global** ("Konferenzen" at `/dashboard`, "Mein Konto", administration) and **one
conference** ("Übersicht" and below). "Dashboard" names neither in the UI.

- Wordmark (`MUNify DELEGATOR`) → `/dashboard`; then breadcrumbs, whose conference crumb is
  `ConferenceSwitcher.svelte` (dropdown), also beside the conference side nav. Switching keeps
  the open team page where the caller's roles there allow it (`pathInOtherConference` in
  `#lib/data/teamRoutes`: detail pages lead to their list, query dropped), else the overview.
- Account menu (`UserMenu.svelte`): name + email (→ "Mein Konto": profile, notifications for team
  members (`my-account/notifications`: `NotificationScheduleSection` with delay, pause and summary as
  selects saving on change, then the matrix of `NotificationRow`s with mail, Slack and summary
  toggles; the mails to the team lock their last channel on), scanners for participant care, "KI-Zugang" for team members of any conference and system
  admins: MCP address as a `CopySnippet` (also the guides' commands) with `McpSetupGuides` (a guide per common AI app, `mcpClientGuides.ts`), the conferences their assistant reaches with `AiAccessSwitch`, own
  `AiAuditLog`; both in `#lib/components/aiAccess/`, shared with the team page `team/ai-log`),
  "Konferenzen", "Administration" for system admins (create conference, CHASE link, Slack
  workspaces), feedback, logout, language.
- A strip atop the bar marks impersonation (yellow) and the dev server (red).
- The conference list has no sidebar. A conference's team gets `SideNavigationDrawer` (via
  `ConferenceShell`): always shown on desktop, behind the burger on mobile, headed by switcher and
  "Übersicht"; no logo, back or home buttons.

### NavMenu

`#lib/components/navMenu/`: `NavMenu` > `NavMenuButton` (`title`, `href`, `icon` as `ph-…` class)
and `NavMenuDetails` (`title`, `icon`; a labelled group with indented entries, does not collapse).
`NavMenuButton` also takes:

- `attention` + `attentionLabel` (screen reader text and tooltip): a pinging red dot for something
  wanting a look (`PlausibilityNavButton` while duplicate pairs await a decision; fetched on its own
  so the menu doesn't wait).
- `includeSubpages`: stays active below its `href`, for lists whose detail pages aren't in the menu
  (surveys and `survey/[surveyId]`); such a detail page carries a back link to its list.

### Breadcrumbs

`(authenticated)/Breadcrumbs.svelte`, built by sveltekit-breadcrumbs from `+page.svelte` paths.
Rules, checked by `(authenticated)/breadcrumbs.test.ts`:

- Every folder name of a page needs an entry in `(authenticated)/breadcrumbs.ts` (`[param]` by its
  name; `conferenceId` is drawn as the switcher).
- **No page in a route group** (`(name)/`): the library can't see through it. Share layout through a
  component (`team/TeamManagementPage.svelte`).
- A static folder beats a `[param]` sibling (`dashboard/create` vs `dashboard/[conferenceId]`);
  `staticFirst` orders them, as the library takes the first fit.

A folder without its own page is a plain-text crumb; `team` is omitted (the side nav says where you are).

### ConferenceShell

`[conferenceId]/ConferenceShell.svelte` (from `+layout@(authenticated).svelte`) frames every page of
a conference. For the team it draws `ConferenceNavMenu.svelte`: **Übersicht**, then
`#lib/data/teamRoutes.ts` filtered by what the caller may open, so a page is in the menu exactly
when the guard (`team/+layout.ts`) lets them in; the command palette reads the same registry. A new
team page is one registry entry; its `roles` say who may open it. Non-team users get no menu;
participant pages bring `BackToDashboard`, which hides itself beside the menu by CSS
(`group-has-[[data-conference-menu]]/conference:hidden`).

### Tabs

`#lib/components/tabs/`: `<Tabs><Tab title icon active onclick /></Tabs>`, content switched with
`{#if}` on your own state (or URL state). `tourAnchor` on `Tabs` sets its `data-tour`; `class`
replaces its default size and spacing (`sm:tabs-lg mb-6`; `class=""` inline beside other controls).
A `Tab` with `href` is a link (a page of its own), without one a button; `icon` is optional. Never
hand-roll a `role="tablist"`.

## Status Indicators

- **`StatusLight`** (`#lib/components/StatusLight.svelte`): `color` (`success`, `warning`, `error`,
  `info`), `blink` (default true), `size` (`xs`–`xl`), `tooltip`.
- **`OptionalTooltip`**: `<OptionalTooltip tip={…}>` wraps children in a DaisyUI tooltip only when
  `tip` is set (e.g. a track that may have a description).
- **Badges**: DaisyUI `badge badge-success | badge-warning | badge-error | badge-info | badge-neutral`.

## Icons

[Phosphor](https://phosphoricons.com), as MUNify CHASE. The root layout loads regular, fill and
duotone from `@phosphor-icons/web`; names are Phosphor's (`@phosphor-icons/core`), not Font Awesome's.

- Duotone is the default look: `<i aria-hidden="true" class="ph-duotone ph-user"></i>`; `ph-fill`
  for active states; regular `ph` for brand logos (`ph ph-github-logo`). Size/colour via Tailwind
  (`text-2xl`, `text-success`). Animations in `app.css`: `animate-spin` (spinner), beat, fade,
  `icon-shake`.
- Icon props take the bare name (`icon="users"`) unless the component's doc comment says it's a
  class (`ph-users`, as in `teamRoutes.ts`, `NavMenuButton`, `SideDrawer`).
- Icons stored in the DB (`conferenceRole.icon`, `calendarEntry.icon`) are bare Phosphor names; the
  API refuses others (`iconArgSchema`, `#api/services/iconName`). Pick them with `IconPicker`
  (`#lib/components/IconPicker.svelte`, searches the catalogue).
- Glyphs are square: no fixed-width class; set a width (`w-5 text-center`) only where a column of
  icons must line up.

## Color & Theming

DaisyUI semantic classes only, never hard-coded colours:

- Backgrounds: `bg-base-100` (primary), `bg-base-200` (muted), `bg-base-300` (hover/tertiary)
- Text: `text-base-content`, `text-base-content/60` (muted), `text-primary`, `text-secondary`
- Status: `text-/bg-success`, `-warning`, `-error`, `-info`
- Borders: `border-base-200` (light), `border-base-300` (medium)

## Brand (logos, favicons)

Everything with the MUNify / DELEGATOR mark comes from `@deutschemodelunitednations/munify-brand`
(its `GUIDELINES.md` has the rules); `static/` holds no icon, manifest or splash screen.

- In the UI: `<Logo product="delegator" />` (lockup) or `variant="symbol"`, inline SVG sized by
  class (`h-5 w-auto`, `size-6`). It fills with `--munify-logo`, which `app.css` sets to white in
  the dark theme. Inside a link that has an `aria-label`, pass `decorative`.
- Favicons, app icons, the web app manifest (our fields are the `manifest` option of `munifyBrand`
  in `vite.config.ts`), light and dark iOS launch images and the social card: the Vite plugin
  serves them at `/favicon.ico`, `/apple-touch-icon.png` and `/brand/*`, `<BrandHead>` in the
  root layout links them.

## Layout Patterns

- Centred page: `flex w-full flex-col items-center` > `w-full max-w-4xl`
- Dashboard: `flex w-full flex-col gap-10` with `ConferenceHeader` then `DashboardSection`s
- Card grid: `grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3` of
  `card bg-base-100 border border-base-200 shadow-sm` > `card-body`

## Navigation

Client-side navigations are instant: the next page's skeleton shows at once, pages cross-fade, a
top bar reports a still-loading navigation. Code in `src/lib/components/navigation/` and `#lib/helpers/`.

### PageBoundary

`navigation/PageBoundary.svelte`: layouts wrap their pages in it. A `<svelte:boundary>` whose
`pending` is a `PageSkeleton`, re-created per `key` (a settled boundary never shows `pending`
again); `pending` is passed only in the browser, so full loads still SSR with content. Props: `key`,
`skeleton` (`SkeletonLayout`, default `PAGE_SKELETON`). Key it with
`boundaryKey({ pathname, frames: ['team/assignment'] })` (`#lib/helpers/boundaryKey`): pages below
a frame share one key because that layout has its own boundary.

A failed page shows `LoadError` with a retry (a full reload once `updated.current` says a release
replaced this tab's build). The boundary logs nothing: SvelteKit hands the error to `handleError`
first (`hooks.client.ts`, `clientErrorHandler` in `#lib/sentryNoise`), which reports it once, logs
failed connections, outdated-build errors and imports whose chunk is there again (or unreachable) as
warnings, and the boundary only gets a stand-in. An import while `version.json` cannot be reached
(a rolling update) counts as a failed connection (`releaseState`); one naming no chunk (Safari) asks
for the release again a moment later before it is reported. Unhandled rejections (an uncaught lazy
import, SvelteKit's `{ status, message }` from a failed preload) get the same filter in Sentry's
`beforeSend` (`clientNoiseFilter`).

Used in `ConferenceShell` (`DASHBOARD_SKELETON` for the overview, else `teamSkeletonForPath`), the
assignment layout (below its tabs, `ASSIGNMENT_TAB_SKELETONS`), the paper hub layout (below its back
link), `dashboard/+layout.svelte`. **A layout keeping state across its pages must not sit inside a
pathname-keyed boundary**: make it a frame in `boundaryKey` with its own `PageBoundary`. **A layout's
`PageBoundary` must not wait for its `await`s**: declare its `key`/`skeleton` before the first
`await`, and let nothing the pages read come from after it. Otherwise a full load hydrates the page
only once that data is there, and a link clicked meanwhile hydrates the _next_ page against the old
page's HTML (error page, `null.nodeType`). `pageBoundaryHydration.test.ts` checks the layouts; the
guide's waits on purpose (its pages read the seeded draft).

### PageSkeleton

`navigation/PageSkeleton.svelte`: draws a `SkeletonLayout` (`role="status"`, `aria-busy`,
`data-skeleton`), invisible for 120 ms (`.page-skeleton` in `app.css`) so cache hits never flash it.
A layout is a tree of `SkeletonNode`s (`skeletonShapes.ts`): with `children` a plain element, without
a grey block. **Each team page has its own** in `#lib/data/teamSkeletons.ts`, drawn after the page
(wrapper classes, grids, breakpoints, sections populated) so nothing jumps. Build from the shared
blocks (`dataGrid`, `tabs`, `formSection`, `field`, `stat`, `toggle`, `paragraph`, `table`); write
class strings whole (Tailwind finds only literals). New team page: a `TEAM_SKELETONS` entry named as
its registry entry's `skeleton`; a differing page below an entry (detail page, a page it `owns`):
`SUBPAGE_SKELETONS`. **When a page's layout changes, change its skeleton.**

### NavigationProgress

`navigation/NavigationProgress.svelte`, once in the root layout: thin `bg-primary` top bar while
`navigating.to` is set, after 200 ms.

### View transitions

`enableViewTransitionApi()` (`#lib/helpers/viewTransitionApi.svelte`, root layout) wraps non-shallow
navigations in `document.startViewTransition`; `app.css` animates (off under
`prefers-reduced-motion`). Persistent parts stay put via `view-transition-name`: `app-header`
(`AuthenticatedHeader`), `team-nav` (`SideNavigationDrawer`), `app-footer` (`Footer`). **Names must
be unique on the page** or the browser skips the transition. Same name on two pages morphs an
element (`thing-{id}`).

### Code preloading

`data-sveltekit-preload-data="hover"` on `<body>` (app.html); the team side nav adds
`data-sveltekit-preload-code="viewport"`.

### Svelte transitions

Overlays animate through Svelte transitions, never CSS classes toggled on mount (daisyUI's `.modal`
transition never runs on an element created open): `Modal` and `DialogHost` fade with the box
scaling from 96 %, `Drawer` and `SlidePanel` fly in from the edge, the command palette drops in,
`MaintenanceBanner` slides. Use `transition:slide` for blocks appearing inside a page (banners,
collapsibles), `transition:fade` for overlays; 150–300 ms.

## Common Patterns

- **Loading**: whole pages get the layout's `PageBoundary` skeleton. A part loading on its own wraps
  itself in `<svelte:boundary>` with a `pending` snippet. Primitives:
  `loading loading-spinner loading-md`, `skeleton h-4 w-full`, `loading loading-dots loading-sm`.
  A big tree behind a small structure loads the structure first (awaited, live, often cached) and
  draws it with `skeleton` placeholders where the big data goes, not a spinner (the paper hub:
  `paperHubStructure.ts`, `PaperTable`/`PaperMatrix` with papers still `undefined`).
- **Empty states**: centred `flex flex-col items-center justify-center py-12 text-center`, a
  `ph-duotone ph-tray text-4xl text-base-content/30 mb-4` icon, `text-base-content/60` text.
- **Buttons**: `btn btn-primary` (primary), `btn btn-ghost` (secondary), `btn btn-error` (danger),
  `btn btn-square btn-ghost btn-sm` + icon + `aria-label` (icon button).
- **Copy buttons** call `copyText({ text, success })` (`#lib/utils/copyText`): toasts `success`,
  or `failure` / "Kopieren fehlgeschlagen" when the browser refuses; never `navigator.clipboard` directly.
- **Downloads** go through `#lib/utils/downloadHelpers` (`triggerDownload`, `downloadJSON`,
  `downloadPDF`, `downloadCSV`, `downloadFromURL`); `triggerDownload` revokes the object URL a
  second after the click. Never build an `<a download>` by hand.
- **Formatting**: amounts `formatMoney` (`#lib/helpers/paymentFormat`), file sizes `formatFileSize`
  (`#lib/helpers/fileSize`), "time ago" `timeAgo` (`#lib/helpers/timeAgo`, `Intl.RelativeTimeFormat`),
  calendar days such as birthdays `calendarDayText` (`#lib/helpers/calendarDay`, UTC).

## URL State Management

`sveltekit-search-params` v4: `queryParameters({ tab: true, page: ssp.number(1) })` returns a
reactive object; read `params.x`, assign to navigate, assign `null` to drop the key. Call it during
component init (before any `await`). Name it `params`, and the route prop `routeParams` where both exist.

## Checklist for New UI Features

1. Reuse a component from `src/lib/components/` if one exists
2. Group form fields (`FormFieldset` / `FormSection`)
3. DaisyUI classes before custom CSS; semantic colours only
4. Loading and empty states
5. Responsive, mobile-first
6. Accessibility rules above (labels, `aria-hidden` icons, state attributes)
7. All user-facing text through Paraglide (`m.…()` from `#lib/paraglide/messages`)
8. A team page gets a registry entry and a skeleton; update the manual (CLAUDE.md §11)
