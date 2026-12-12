# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: dashboard/postal-deadline.spec.ts >> once the documents deadline passed, the page says so and nothing is locked
- Location: e2e/dashboard/postal-deadline.spec.ts:44:1

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: expect(locator).toContainText(expected) failed

Locator: getByTestId('postal-deadline')
Expected substring: "08.02.2027"
Error: element(s) not found

Call log:
  - Expect "toContainText" getByTestId('postal-deadline') with timeout 30000ms
  - waiting for getByTestId('postal-deadline')
  - Test timeout of 30000ms exceeded.

```

```yaml
- link "Zum Inhalt springen":
  - /url: "#main-content"
- region "Notifications alt+T"
- banner:
  - link "MUNify DELEGATOR":
    - /url: /dashboard
  - list:
    - listitem:
      - link "Konferenzen":
        - /url: https://localhost:4173/dashboard
    - listitem:
      - button "E2E Postal Deadline Conference"
    - listitem:
      - link "Anmeldeunterlagen":
        - /url: https://localhost:4173/dashboard/e2e00000conference0000pdl/documents
  - button "Hilfe": 
  - group: Testperson eCe-pdl-polly
- main:
  - link "Zurück zur Übersicht":
    - /url: /dashboard/e2e00000conference0000pdl
  - heading "Anmeldeunterlagen" [level=1]
  - status: Für deine Teilnahme gibt es nichts zu unterschreiben.
- contentinfo:
  - navigation:
    - link "Startseite":
      - /url: /
    - link "Handbuch":
      - /url: /docs/user-manual/participant/dashboard#documents
    - link "Impressum & Datenschutz":
      - /url: https://dmun.de/legal
  - button "English"
  - button "Deutsch" [pressed]
  - 'button "Farbschema: System"'
  - button "Hoher Kontrast"
  - navigation "Social Media":
    - link "Instagram":
      - /url: https://www.instagram.com/dmun_ev/
    - link "YouTube":
      - /url: https://www.youtube.com/user/DeutscheMUNeV
    - link "GitHub":
      - /url: https://github.com/deutschemodelunitednations
  - paragraph: Ein Service von
  - link "DMUN – Deutsche Model United Nations e.V.":
    - /url: https://dmun.de
    - img "DMUN – Deutsche Model United Nations e.V."
  - paragraph: Copyright © 2024-2027 - Alle Rechte vorbehalten von Deutsche Model United Nations e.V.
  - text: "Version: nightly SHA: unknown"
```

# Test source

```ts
  1  | import { test, expect, type Page } from '../support/test';
  2  | import { fixedTestUser, loginAs } from '../support/auth';
  3  | import { POSTAL_DEADLINE } from '../seed/postalDeadline';
  4  | 
  5  | // The documents deadline (the conference's postal deadline) is shown where the payment deadline
  6  | // is: on the documents page, in the participant's personal status and in the team's timeline. It
  7  | // only informs; nothing is locked once it passed (e2e/seed/postalDeadline.ts).
  8  | 
  9  | const { conferenceId } = POSTAL_DEADLINE;
  10 | 
  11 | /** Signs in and opens `path` with the browser's clock at `now`. */
  12 | async function open(
  13 | 	page: Page,
  14 | 	{ userId, path, now }: { userId: string; path: string; now: string }
  15 | ) {
  16 | 	await loginAs(page, fixedTestUser(userId));
  17 | 	await page.clock.setSystemTime(new Date(now));
  18 | 	await page.goto(path);
  19 | }
  20 | 
  21 | test('the participant sees the documents deadline in the status and on the documents page', async ({
  22 | 	page
  23 | }) => {
  24 | 	await open(page, {
  25 | 		userId: POSTAL_DEADLINE.pollyId,
  26 | 		path: `/dashboard/${conferenceId}`,
  27 | 		now: POSTAL_DEADLINE.beforeDeadlines
  28 | 	});
  29 | 
  30 | 	// Personal status: the deadline under the documents, the payment deadline under the payment
  31 | 	const step = (task: string, hint: string) =>
  32 | 		page.locator('li').filter({ hasText: task }).filter({ hasText: hint });
  33 | 	await expect(step('Anmeldeunterlagen', 'bis 8. Feb.')).toBeVisible({ timeout: 30_000 });
  34 | 	await expect(step('Beitragszahlung', 'bis 1. Feb.')).toBeVisible();
  35 | 
  36 | 	// The documents page: the deadline ahead, not yet passed
  37 | 	await page.goto(`/dashboard/${conferenceId}/documents`);
  38 | 	const deadline = page.getByTestId('postal-deadline');
  39 | 	await expect(deadline).toContainText('Frist');
  40 | 	await expect(deadline).toContainText('08.02.2027');
  41 | 	await expect(deadline).not.toContainText('Frist überschritten');
  42 | });
  43 | 
  44 | test('once the documents deadline passed, the page says so and nothing is locked', async ({
  45 | 	page
  46 | }) => {
  47 | 	await open(page, {
  48 | 		userId: POSTAL_DEADLINE.pollyId,
  49 | 		path: `/dashboard/${conferenceId}/documents`,
  50 | 		now: POSTAL_DEADLINE.afterPostalDeadline
  51 | 	});
  52 | 
  53 | 	const deadline = page.getByTestId('postal-deadline');
> 54 | 	await expect(deadline).toContainText('08.02.2027', { timeout: 30_000 });
     |                         ^ Error: expect(locator).toContainText(expected) failed
  55 | 	await expect(deadline).toContainText('Frist überschritten');
  56 | 	await expect(page.getByText('noch nicht freigeschaltet')).toHaveCount(0);
  57 | });
  58 | 
  59 | test('the team timeline lists the postal deadline and leads to the postal registration', async ({
  60 | 	page
  61 | }) => {
  62 | 	await open(page, {
  63 | 		userId: POSTAL_DEADLINE.managementId,
  64 | 		path: `/dashboard/${conferenceId}`,
  65 | 		now: POSTAL_DEADLINE.beforeDeadlines
  66 | 	});
  67 | 
  68 | 	const timeline = page.getByTestId('widget-timeline');
  69 | 	const milestone = timeline
  70 | 		.getByTestId('milestone')
  71 | 		.filter({ hasText: 'Frist postalische Anmeldung' });
  72 | 	await expect(milestone).toContainText('8.2.', { timeout: 30_000 });
  73 | 	await expect(
  74 | 		timeline.getByTestId('milestone').filter({ hasText: 'Zahlungsfrist' })
  75 | 	).toBeVisible();
  76 | 	await milestone.getByRole('link', { name: 'Frist postalische Anmeldung' }).click();
  77 | 	await expect(page).toHaveURL(new RegExp(`/dashboard/${conferenceId}/team/postal-registration`));
  78 | });
  79 | 
  80 | test.describe('in a browser in another time zone', () => {
  81 | 	// The postal deadline, 23:59 in Berlin on 8 February, is already the 9th in Tokyo
  82 | 	test.use({ timezoneId: 'Asia/Tokyo' });
  83 | 
  84 | 	test('the participant still reads the conference day of the deadline', async ({ page }) => {
  85 | 		await open(page, {
  86 | 			userId: POSTAL_DEADLINE.pollyId,
  87 | 			path: `/dashboard/${conferenceId}`,
  88 | 			now: POSTAL_DEADLINE.beforeDeadlines
  89 | 		});
  90 | 		const step = page.locator('li').filter({ hasText: 'Verbindliche Anmeldung' });
  91 | 		await expect(step).toContainText('bis 8. Feb.', { timeout: 30_000 });
  92 | 
  93 | 		await page.goto(`/dashboard/${conferenceId}/documents`);
  94 | 		await expect(page.getByTestId('postal-deadline')).toContainText('08.02.2027');
  95 | 	});
  96 | });
  97 | 
```