# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: documents/team-editor.spec.ts >> the content lead orders the documents and sets when one is asked
- Location: e2e/documents/team-editor.spec.ts:12:1

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: getByRole('navigation', { name: /Application documents/ }).locator('li button .font-medium')
Timeout: 5000ms
- Expected  - 1
+ Received  + 1

  Array [
-   "Verbindliche Anmeldung",
    "Vertragsbedingungen",
+   "Verbindliche Anmeldung",
  ]

Call log:
  - Expect "toHaveText" getByRole('navigation', { name: /Application documents/ }).locator('li button .font-medium') with timeout 5000ms
  - waiting for getByRole('navigation', { name: /Application documents/ }).locator('li button .font-medium')
    13 × locator resolved to 2 elements

```

# Page snapshot

```yaml
- generic [ref=f3e2]:
  - link "Skip to content" [ref=f3e3] [cursor=pointer]:
    - /url: "#main-content"
  - region "Notifications alt+T"
  - generic [ref=f3e5]:
    - banner [ref=f3e6]:
      - generic [ref=f3e7]:
        - text: 
        - generic [ref=f3e8]:
          - link "MUNify DELEGATOR" [ref=f3e9] [cursor=pointer]:
            - /url: /dashboard
          - list [ref=f3e18]:
            - listitem [ref=f3e19]:
              - link "Conferences" [ref=f3e20] [cursor=pointer]:
                - /url: https://localhost:4173/dashboard
                - generic [aria-hidden] [ref=f3e21]: 
              - generic [aria-hidden] [ref=f3e24] [cursor=pointer]: 
            - listitem [ref=f3e25]:
              - button "E2E Documents A" [ref=f3e26] [cursor=pointer]:
                - generic [aria-hidden] [ref=f3e27]: 
                - generic [aria-hidden] [ref=f3e29]: 
              - generic [aria-hidden] [ref=f3e31] [cursor=pointer]: 
            - text: 
            - listitem [ref=f3e32]:
              - link "Postal Registration" [ref=f3e33] [cursor=pointer]:
                - /url: https://localhost:4173/dashboard/e2e00000conference0000040/team/postal-registration
                - generic [aria-hidden] [ref=f3e34]: 
        - generic [ref=f3e36]:
          - generic [ref=f3e37]:
            - button "Help" [ref=f3e38] [cursor=pointer]:
              - generic [ref=f3e39]: 
            - text:   
          - group [ref=f3e40]:
            - generic "Testperson eCe-documents-content-lead-a" [ref=f3e41] [cursor=pointer]:
              - generic [aria-hidden] [ref=f3e42]: 
    - main [ref=f3e44]:
      - generic [ref=f3e45]:
        - navigation "Page navigation" [ref=f3e47]:
          - list [ref=f3e49]:
            - listitem "Overview" [ref=f3e50]:
              - link "Overview" [ref=f3e51] [cursor=pointer]:
                - /url: /dashboard/e2e00000conference0000040
                - generic [aria-hidden] [ref=f3e52]: 
            - listitem [ref=f3e54]
            - listitem "Statistics" [ref=f3e56]:
              - link "Statistics" [ref=f3e57] [cursor=pointer]:
                - /url: /dashboard/e2e00000conference0000040/team/stats
                - generic [aria-hidden] [ref=f3e58]: 
            - listitem "Settings" [ref=f3e60]:
              - link "Settings" [ref=f3e61] [cursor=pointer]:
                - /url: /dashboard/e2e00000conference0000040/team/configuration
                - generic [aria-hidden] [ref=f3e62]: 
            - listitem "Paper Hub" [ref=f3e64]:
              - link "Paper Hub" [ref=f3e65] [cursor=pointer]:
                - /url: /dashboard/e2e00000conference0000040/paperhub
                - generic [aria-hidden] [ref=f3e66]: 
            - listitem [ref=f3e68]:
              - generic [ref=f3e69]:
                - generic [aria-hidden] [ref=f3e70]: 
                - text: Workflows
              - list [ref=f3e71]:
                - listitem "Seat planning" [ref=f3e72]:
                  - link "Seat planning" [ref=f3e73] [cursor=pointer]:
                    - /url: /dashboard/e2e00000conference0000040/team/seat-planning
                    - generic [aria-hidden] [ref=f3e74]: 
                - listitem "Committees and Agenda Items" [ref=f3e76]:
                  - link "Committees and Agenda Items" [ref=f3e77] [cursor=pointer]:
                    - /url: /dashboard/e2e00000conference0000040/team/committees
                    - generic [aria-hidden] [ref=f3e78]: 
                - listitem "Postal Registration" [ref=f3e80]:
                  - link "Postal Registration" [ref=f3e81] [cursor=pointer]:
                    - /url: /dashboard/e2e00000conference0000040/team/postal-registration
                    - generic [aria-hidden] [ref=f3e82]: 
                - listitem "Entrance & Attendance" [ref=f3e84]:
                  - link "Entrance & Attendance" [ref=f3e85] [cursor=pointer]:
                    - /url: /dashboard/e2e00000conference0000040/team/attendance
                    - generic [aria-hidden] [ref=f3e86]: 
            - listitem [ref=f3e88]:
              - generic [ref=f3e89]:
                - generic [aria-hidden] [ref=f3e90]: 
                - text: Communication
              - list [ref=f3e91]:
                - listitem "Announcements" [ref=f3e92]:
                  - link "Announcements" [ref=f3e93] [cursor=pointer]:
                    - /url: /dashboard/e2e00000conference0000040/team/announcement
                    - generic [aria-hidden] [ref=f3e94]: 
                - listitem "Guide" [ref=f3e96]:
                  - link "Guide" [ref=f3e97] [cursor=pointer]:
                    - /url: /dashboard/e2e00000conference0000040/team/guide
                    - generic [aria-hidden] [ref=f3e98]: 
                - listitem "Messages" [ref=f3e100]:
                  - link "Messages" [ref=f3e101] [cursor=pointer]:
                    - /url: /dashboard/e2e00000conference0000040/team/messages
                    - generic [aria-hidden] [ref=f3e102]: 
            - listitem [ref=f3e104]
            - listitem [ref=f3e106]:
              - link "Manual for this page" [ref=f3e107] [cursor=pointer]:
                - /url: /en/docs/user-manual/team/formalities#postal-registration
                - generic [aria-hidden] [ref=f3e108]: 
                - generic [aria-hidden] [ref=f3e110]: 
            - listitem [ref=f3e111]:
              - button "Take the tour" [ref=f3e112] [cursor=pointer]:
                - generic [aria-hidden] [ref=f3e113]: 
        - generic [ref=f3e116]:
          - tablist [ref=f3e117]:
            - tab [selected] [ref=f3e118] [cursor=pointer]:
              - generic [ref=f3e119]:
                - generic [aria-hidden] [ref=f3e120]: 
                - text: Application documents
          - generic [ref=f3e122]:
            - paragraph [ref=f3e123]: What participants sign and read. Changes reach them only once you publish a new version.
            - generic [ref=f3e124]:
              - navigation "Application documents 2" [ref=f3e126]:
                - generic [aria-hidden]:
                  - generic:
                    - generic [aria-hidden]: 
                    - text: "2"
                  - button:
                    - generic:
                      - generic [aria-hidden]: 
                    - generic: VE
                  - button:
                    - generic:
                      - generic [aria-hidden]: 
                    - generic: VA
                  - generic:
                    - button:
                      - generic [aria-hidden]: 
                - generic [ref=f3e127]:
                  - heading "Application documents 2" [level=2] [ref=f3e129]
                  - list [ref=f3e130]:
                    - listitem [ref=f3e131]:
                      - button "Vertragsbedingungen (Reference document) 1 Version 1" [ref=f3e132] [cursor=pointer]:
                        - generic [ref=f3e133]:
                          - generic [aria-hidden] [ref=f3e134]: 
                          - generic [aria-hidden] [ref=f3e135]: 
                          - generic "Vertragsbedingungen" [ref=f3e136]
                          - generic [ref=f3e137]: (Reference document)
                        - generic "Version 1" [ref=f3e139]:
                          - generic [aria-hidden] [ref=f3e140]: 
                          - text: "1"
                    - listitem [ref=f3e142]:
                      - button "Verbindliche Anmeldung (To be signed) Guardians 1 Version 1 1 1 signed" [active] [ref=f3e143] [cursor=pointer]:
                        - generic [ref=f3e144]:
                          - generic [aria-hidden] [ref=f3e145]: 
                          - generic [aria-hidden] [ref=f3e146]: 
                          - generic "Verbindliche Anmeldung" [ref=f3e147]
                          - generic [ref=f3e148]: (To be signed)
                        - generic [ref=f3e149]:
                          - generic "Minors need their guardians for it (consent field in the text)" [ref=f3e150]:
                            - generic [aria-hidden] [ref=f3e151]: 
                            - generic [ref=f3e152]: Guardians
                          - generic "Version 1" [ref=f3e153]:
                            - generic [aria-hidden] [ref=f3e154]: 
                            - text: "1"
                          - generic "1 signed" [ref=f3e156]:
                            - generic [aria-hidden] [ref=f3e157]: 
                            - text: "1"
                  - button "Add document" [ref=f3e160] [cursor=pointer]:
                    - generic [aria-hidden] [ref=f3e161]: 
                    - text: Add document
              - generic [ref=f3e162]:
                - generic [aria-hidden] [ref=f3e163]: 
                - paragraph [ref=f3e164]: No document selected
                - paragraph [ref=f3e165]: Pick an entry on the left to view and edit it.
  - contentinfo [ref=f3e167]:
    - navigation [ref=f3e168]:
      - link "Home" [ref=f3e169] [cursor=pointer]:
        - /url: /
      - link "User manual" [ref=f3e170] [cursor=pointer]:
        - /url: /en/docs/user-manual/team/formalities#postal-registration
      - link "Imprint & Privacy Policy" [ref=f3e171] [cursor=pointer]:
        - /url: https://dmun.de/legal
    - generic [ref=f3e172]:
      - generic [ref=f3e173]:
        - button "English" [pressed] [ref=f3e174] [cursor=pointer]
        - button "Deutsch" [ref=f3e177] [cursor=pointer]
      - 'button "Colour scheme: System" [ref=f3e180] [cursor=pointer]':
        - generic [aria-hidden] [ref=f3e182]: 
      - button "High contrast" [ref=f3e183] [cursor=pointer]:
        - generic [aria-hidden] [ref=f3e184]: 
        - text: High contrast
    - navigation "Social Media" [ref=f3e185]:
      - generic [ref=f3e186]:
        - link "Instagram" [ref=f3e187] [cursor=pointer]:
          - /url: https://www.instagram.com/dmun_ev/
          - generic [aria-hidden] [ref=f3e188]: 
        - link "YouTube" [ref=f3e189] [cursor=pointer]:
          - /url: https://www.youtube.com/user/DeutscheMUNeV
          - generic [aria-hidden] [ref=f3e190]: 
        - link "GitHub" [ref=f3e191] [cursor=pointer]:
          - /url: https://github.com/deutschemodelunitednations
          - generic [aria-hidden] [ref=f3e192]: 
    - generic [ref=f3e193]:
      - paragraph [ref=f3e194]: A service by
      - link [ref=f3e195] [cursor=pointer]:
        - /url: https://dmun.de
        - img "DMUN – Deutsche Model United Nations e.V." [ref=f3e196]
      - paragraph [ref=f3e197]: Copyright © 2024-2026 - All rights reserved by Deutsche Model United Nations e.V.
      - generic [ref=f3e198]:
        - generic [ref=f3e199]:
          - generic [ref=f3e200]: "Version:"
          - generic [ref=f3e201]: nightly
        - generic [ref=f3e202]:
          - generic [ref=f3e203]: "SHA:"
          - generic [ref=f3e204]: unknown
```

# Test source

```ts
  1  | import { test, expect } from '../support/test';
  2  | import { fixedTestUser, loginAs } from '../support/auth';
  3  | import { E2E_DOCUMENTS } from '../seed/documents';
  4  | 
  5  | // The documents tab of the postal registration (`team/postal-registration?tab=documents`,
  6  | // DocumentsManager): the list is ordered by keyboard (and dragging), the order is kept; the list
  7  | // shows each document's attributes as badges, its condition included; the panel beside the text
  8  | // edits a field. Conference A of the documents fixture, its content lead.
  9  | 
  10 | const d = E2E_DOCUMENTS;
  11 | 
  12 | test('the content lead orders the documents and sets when one is asked', async ({ page }) => {
  13 | 	await loginAs(page, fixedTestUser(d.people.contentLeadA));
  14 | 	await page.goto(`/en/dashboard/${d.conferenceA}/team/postal-registration?tab=documents`);
  15 | 	// the content lead takes in no post: the documents are their one tab
  16 | 	await expect(page.getByRole('tab')).toHaveText(['Application documents']);
  17 | 
  18 | 	// nothing is picked at first: the list takes the whole width, no editor beside it
  19 | 	await expect(page.getByRole('button', { name: 'Change title' })).toHaveCount(0);
  20 | 
  21 | 	const list = page.getByRole('navigation', { name: /Application documents/ });
  22 | 	const titles = list.locator('li button .font-medium');
  23 | 	await expect(titles).toHaveText(['Verbindliche Anmeldung', 'Vertragsbedingungen']);
  24 | 
  25 | 	// Alt+↓ moves the contract below the terms, and the order stays after a reload
  26 | 	await list.getByRole('button', { name: /Verbindliche Anmeldung/ }).press('Alt+ArrowDown');
  27 | 	await expect(titles).toHaveText(['Vertragsbedingungen', 'Verbindliche Anmeldung']);
  28 | 	await page.reload();
  29 | 	await expect(titles).toHaveText(['Vertragsbedingungen', 'Verbindliche Anmeldung']);
  30 | 
  31 | 	// and back, as the fixture has it
  32 | 	await list.getByRole('button', { name: /Verbindliche Anmeldung/ }).press('Alt+ArrowUp');
> 33 | 	await expect(titles).toHaveText(['Verbindliche Anmeldung', 'Vertragsbedingungen']);
     |                       ^ Error: expect(locator).toHaveText(expected) failed
  34 | 
  35 | 	await list.getByRole('button', { name: /Verbindliche Anmeldung/ }).click();
  36 | 	// the pen beside the heading edits the title in place; Escape keeps the old one
  37 | 	await page.getByRole('button', { name: 'Change title' }).click();
  38 | 	const titleInput = page.getByRole('textbox', { name: 'Title' });
  39 | 	await expect(titleInput).toHaveValue('Verbindliche Anmeldung');
  40 | 	await titleInput.fill('Neue Anmeldung');
  41 | 	await titleInput.press('Escape');
  42 | 	await expect(page.getByRole('heading', { name: 'Verbindliche Anmeldung' })).toBeVisible();
  43 | 
  44 | 	// no settings beside the text: whom it asks follows from its fields
  45 | 	await expect(page.getByText('Settings', { exact: true })).toHaveCount(0);
  46 | 
  47 | 	// whether guardians sign is the document's switch, saved like the title and kept on reload
  48 | 	const guardians = page.getByRole('checkbox', { name: "Minors need their guardians' signature" });
  49 | 	await expect(guardians).toBeChecked();
  50 | 	await guardians.uncheck();
  51 | 	await expect(page.getByTestId('document-save-state')).toContainText('Saved');
  52 | 	await page.reload();
  53 | 	await expect(guardians).not.toBeChecked();
  54 | 	await guardians.check();
  55 | 	await expect(page.getByTestId('document-save-state')).toContainText('Saved');
  56 | 
  57 | 	// with no field picked, the column beside the text offers what to insert, no field panel
  58 | 	await expect(page.getByRole('region', { name: 'Fields' })).toBeVisible();
  59 | 	await expect(page.getByRole('complementary', { name: 'Settings of the selection' })).toHaveCount(
  60 | 		0
  61 | 	);
  62 | 
  63 | 	// nothing was changed, so nothing waits to be saved
  64 | 	await expect(page.getByTestId('document-save-state')).toContainText('Saved');
  65 | });
  66 | 
```