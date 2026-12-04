# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: dashboard/postal-guide.spec.ts >> the documents come after checking the details and watching the hints, and it remembers where one was
- Location: e2e/dashboard/postal-guide.spec.ts:14:1

# Error details

```
Error: expect(locator).toHaveAttribute(expected) failed

Locator: getByRole('link', { name: 'Profil aktualisieren' })
Expected pattern: /my-account\?redirect=.*postal-registration/
Error: strict mode violation: getByRole('link', { name: 'Profil aktualisieren' }) resolved to 2 elements:
    1) <a class="btn btn-ghost" href="/my-account?redirect=https%3A%2F%2Flocalhost%3A4173%2Fdashboard%2Fe2e00000conference0000pgd%2Fpostal-registration">…</a> aka getByRole('listitem').filter({ hasText: 'Deine Angaben Penny Post,' }).getByRole('link')
    2) <a class="btn" href="/my-account?redirect=https%3A%2F%2Flocalhost%3A4173%2Fdashboard%2Fe2e00000conference0000pgd%2Fpostal-registration">…</a> aka getByRole('link', { name: 'Profil aktualisieren' }).nth(1)

Call log:
  - Expect "toHaveAttribute" getByRole('link', { name: 'Profil aktualisieren' }) with timeout 5000ms
  - waiting for getByRole('link', { name: 'Profil aktualisieren' })

```

# Page snapshot

```yaml
- generic [ref=f1e2]:
  - link "Zum Inhalt springen" [ref=f1e3] [cursor=pointer]:
    - /url: "#main-content"
  - region "Notifications alt+T"
  - generic [ref=f1e5]:
    - banner [ref=f1e6]:
      - generic [ref=f1e7]:
        - generic [ref=f1e8]:
          - link "MUNify DELEGATOR" [ref=f1e9] [cursor=pointer]:
            - /url: /dashboard
          - list [ref=f1e18]:
            - listitem [ref=f1e19]:
              - link "Konferenzen" [ref=f1e20] [cursor=pointer]:
                - /url: https://localhost:4173/dashboard
                - generic [aria-hidden] [ref=f1e21]: 
              - generic [aria-hidden] [ref=f1e24] [cursor=pointer]: 
            - listitem [ref=f1e25]:
              - button "E2E Postal Guide Conference" [ref=f1e26] [cursor=pointer]:
                - generic [aria-hidden] [ref=f1e27]: 
                - generic [aria-hidden] [ref=f1e29]: 
              - generic [aria-hidden] [ref=f1e31] [cursor=pointer]: 
            - listitem [ref=f1e32]:
              - link "Postalische Anmeldung" [ref=f1e33] [cursor=pointer]:
                - /url: https://localhost:4173/dashboard/e2e00000conference0000pgd/postal-registration
                - generic [aria-hidden] [ref=f1e34]: 
        - generic [ref=f1e36]:
          - generic [ref=f1e37]:
            - button "Hilfe" [ref=f1e38] [cursor=pointer]:
              - generic [ref=f1e39]: 
            - text:  
          - generic [ref=f1e40]:
            - button "Testperson eCe-pgd-penny" [ref=f1e41] [cursor=pointer]:
              - generic [aria-hidden] [ref=f1e42]: 
            - text:   
    - main [ref=f1e44]:
      - generic [ref=f1e47]:
        - link "Zurück zur Übersicht" [ref=f1e48] [cursor=pointer]:
          - /url: /dashboard/e2e00000conference0000pgd
          - generic [aria-hidden] [ref=f1e49]: 
          - text: Zurück zur Übersicht
        - heading "Postalische Anmeldung" [level=1] [ref=f1e50]
        - list [ref=f1e51]:
          - listitem [ref=f1e52]:
            - generic [aria-hidden] [ref=f1e55]: 
            - generic [ref=f1e59]:
              - generic [ref=f1e60]:
                - heading "Worum es geht" [level=2] [ref=f1e61]
                - paragraph [ref=f1e62]: Gelesen
              - button "Noch mal ansehen" [ref=f1e63] [cursor=pointer]:
                - generic [aria-hidden] [ref=f1e64]: 
          - listitem [ref=f1e66]:
            - generic [aria-hidden] [ref=f1e69]: 
            - generic [ref=f1e73]:
              - generic [ref=f1e74]:
                - heading "Deine Angaben" [level=2] [ref=f1e75]
                - paragraph [ref=f1e76]: Penny Post, Teststraße 1, 24103 Kiel
              - button "Bearbeiten" [ref=f1e77] [cursor=pointer]:
                - generic [aria-hidden] [ref=f1e78]: 
          - listitem [ref=f1e80]:
            - generic [ref=f1e81]: "3"
            - generic [ref=f1e85]:
              - heading "Volljährigkeit" [level=2] [ref=f1e88]
              - generic [ref=f1e89]:
                - generic [ref=f1e90]:
                  - generic [aria-hidden] [ref=f1e91]: 
                  - generic [ref=f1e92]:
                    - paragraph [ref=f1e93]: Zu Konferenzbeginn (9.12.2026) bist du 34 Jahre alt und damit volljährig.
                    - paragraph [ref=f1e94]: Du unterschreibst alle Dokumente selbst.
                - generic [ref=f1e95]:
                  - paragraph [ref=f1e96]: Ist das richtig?
                  - button "Nein" [active] [pressed] [ref=f1e97] [cursor=pointer]
                  - button "Ja, das stimmt" [ref=f1e98] [cursor=pointer]:
                    - text: Ja, das stimmt
                    - generic [aria-hidden] [ref=f1e99]: 
                - generic [ref=f1e100]:
                  - status [ref=f1e101]: Wir berechnen dein Alter aus deinem Geburtsdatum (1.4.1992). Korrigiere es in deinem Profil, danach geht es hier weiter.
                  - link "Profil aktualisieren" [ref=f1e102] [cursor=pointer]:
                    - /url: /my-account?redirect=https%3A%2F%2Flocalhost%3A4173%2Fdashboard%2Fe2e00000conference0000pgd%2Fpostal-registration
                    - generic [aria-hidden] [ref=f1e103]: 
                    - text: Profil aktualisieren
  - contentinfo [ref=f1e105]:
    - navigation [ref=f1e106]:
      - link "Startseite" [ref=f1e107] [cursor=pointer]:
        - /url: /
      - link "Handbuch" [ref=f1e108] [cursor=pointer]:
        - /url: /docs/user-manual/participant/dashboard#postal-registration
      - link "Impressum & Datenschutz" [ref=f1e109] [cursor=pointer]:
        - /url: https://dmun.de/legal
    - generic [ref=f1e110]:
      - generic [ref=f1e111]:
        - button "English" [ref=f1e112] [cursor=pointer]
        - button "Deutsch" [pressed] [ref=f1e115] [cursor=pointer]
      - button "Hoher Kontrast" [ref=f1e118] [cursor=pointer]:
        - generic [aria-hidden] [ref=f1e119]: 
        - text: Hoher Kontrast
    - navigation "Social Media" [ref=f1e120]:
      - generic [ref=f1e121]:
        - link "Instagram" [ref=f1e122] [cursor=pointer]:
          - /url: https://www.instagram.com/dmun_ev/
          - generic [aria-hidden] [ref=f1e123]: 
        - link "YouTube" [ref=f1e124] [cursor=pointer]:
          - /url: https://www.youtube.com/user/DeutscheMUNeV
          - generic [aria-hidden] [ref=f1e125]: 
        - link "GitHub" [ref=f1e126] [cursor=pointer]:
          - /url: https://github.com/deutschemodelunitednations
          - generic [aria-hidden] [ref=f1e127]: 
    - generic [ref=f1e128]:
      - paragraph [ref=f1e129]: Ein Service von
      - link [ref=f1e130] [cursor=pointer]:
        - /url: https://dmun.de
        - img "DMUN – Deutsche Model United Nations e.V." [ref=f1e131]
      - paragraph [ref=f1e132]: Copyright © 2024-2026 - Alle Rechte vorbehalten von Deutsche Model United Nations e.V.
      - generic [ref=f1e133]:
        - generic [ref=f1e134]:
          - generic [ref=f1e135]: "Version:"
          - generic [ref=f1e136]: nightly
        - generic [ref=f1e137]:
          - generic [ref=f1e138]: "SHA:"
          - generic [ref=f1e139]: unknown
```

# Test source

```ts
  1  | import { test, expect, type Page } from '../support/test';
  2  | import { fixedTestUser, loginAs, waitForHydration } from '../support/auth';
  3  | import { POSTAL_GUIDE } from '../seed/postalGuide';
  4  | 
  5  | // The postal registration goes step by step: what it is about, one's details and age, how to send
  6  | // the documents (to be watched the first time, skippable from then on), then the download.
  7  | 
  8  | const GUIDE_STEPS = 11;
  9  | /** Longer than a step of the guide has to be watched (`SCENE_MS`). */
  10 | const STEP_WATCHED = 6500;
  11 | 
  12 | const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
  13 | 
  14 | test('the documents come after checking the details and watching the hints, and it remembers where one was', async ({
  15 | 	page
  16 | }) => {
  17 | 	const startUrl = `/dashboard/${POSTAL_GUIDE.conferenceId}/postal-registration`;
  18 | 	await loginAs(page, fixedTestUser(POSTAL_GUIDE.pennyId), { startUrl });
  19 | 	const download = button(page, 'Dokumente herunterladen');
  20 | 	const step = (name: string) => page.getByRole('heading', { name, exact: true });
  21 | 
  22 | 	// --- a wrong age leads to the profile and back here; a reopened step closes what follows ---
  23 | 	await expect(page.getByText('Alle Unterschriften müssen handschriftlich sein')).toBeVisible();
  24 | 	await button(page, 'Weiter').click();
  25 | 	await button(page, 'Meine Angaben stimmen').click();
  26 | 	await expect(page.getByText(/damit volljährig/)).toBeVisible();
  27 | 	await button(page, 'Nein').click();
> 28 | 	await expect(page.getByRole('link', { name: 'Profil aktualisieren' })).toHaveAttribute(
     |                                                                         ^ Error: expect(locator).toHaveAttribute(expected) failed
  29 | 		'href',
  30 | 		/my-account\?redirect=.*postal-registration/
  31 | 	);
  32 | 	await button(page, 'Noch mal ansehen').click();
  33 | 	await expect(step('Volljährigkeit')).toHaveCount(0);
  34 | 
  35 | 	// --- it goes on where they left off ---
  36 | 	await expect(async () => {
  37 | 		await page.reload();
  38 | 		await waitForHydration(page);
  39 | 		await expect(button(page, 'Ja, das stimmt')).toBeVisible({ timeout: 2_000 });
  40 | 	}).toPass({ timeout: 15_000 });
  41 | 	await expect(button(page, 'Meine Angaben stimmen')).toHaveCount(0);
  42 | 
  43 | 	// --- the hints cannot be skipped the first time; each opens the next once it was watched ---
  44 | 	// timed by animation frames, which the clock fast-forwards
  45 | 	await button(page, 'Ja, das stimmt').click();
  46 | 	await expect(step('Alles sorgfältig lesen')).toBeVisible();
  47 | 	await expect(page.getByText(/Sieh dir zuerst alle Schritte/)).toBeVisible();
  48 | 	await page.clock.install();
  49 | 	await expect(button(page, 'Gleich geht es weiter')).toBeDisabled();
  50 | 	await expect(button(page, 'Überspringen')).toHaveCount(0);
  51 | 	for (let hint = 1; hint <= GUIDE_STEPS; hint++) {
  52 | 		await expect(page.getByText(`Schritt ${hint} von ${GUIDE_STEPS}`)).toBeVisible();
  53 | 		await page.clock.runFor(STEP_WATCHED);
  54 | 		await button(page, 'Weiter').click();
  55 | 	}
  56 | 	await expect(step('Das Wichtigste im Überblick')).toBeVisible();
  57 | 	await expect(download).toHaveCount(0);
  58 | 	await button(page, 'Weiter').click();
  59 | 	await expect(download).toBeVisible();
  60 | 
  61 | 	// --- completed, it opens at the download; the hints may be watched again, and skipped ---
  62 | 	await expect(async () => {
  63 | 		await page.reload();
  64 | 		await waitForHydration(page);
  65 | 		await expect(download).toBeVisible({ timeout: 2_000 });
  66 | 	}).toPass({ timeout: 15_000 });
  67 | 	await expect(page.getByText(/Eltern|Erziehungsberechtigt/)).toHaveCount(0);
  68 | 	await button(page, 'Noch mal ansehen').last().click();
  69 | 	await button(page, 'Überspringen').click();
  70 | 	await expect(download).toBeVisible();
  71 | });
  72 | 
```