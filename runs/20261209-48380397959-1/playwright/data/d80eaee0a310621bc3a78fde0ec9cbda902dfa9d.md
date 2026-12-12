# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: documents/signing.spec.ts >> a delegate of age signs the contract in the app
- Location: e2e/documents/signing.spec.ts:11:1

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.click: Test timeout of 30000ms exceeded.
Call log:
  - waiting for getByRole('button', { name: 'My details are correct' })

```

# Page snapshot

```yaml
- generic [ref=f2e2]:
  - link "Skip to content" [ref=f2e3] [cursor=pointer]:
    - /url: "#main-content"
  - region "Notifications alt+T"
  - generic [ref=f2e5]:
    - banner [ref=f2e6]:
      - generic [ref=f2e7]:
        - generic [ref=f2e8]:
          - link "MUNify DELEGATOR" [ref=f2e9] [cursor=pointer]:
            - /url: /dashboard
          - list [ref=f2e18]:
            - listitem [ref=f2e19]:
              - link "Conferences" [ref=f2e20] [cursor=pointer]:
                - /url: https://localhost:4173/dashboard
                - generic [aria-hidden] [ref=f2e21]: 
              - generic [aria-hidden] [ref=f2e24] [cursor=pointer]: 
            - listitem [ref=f2e25]:
              - button "E2E Documents C" [ref=f2e26] [cursor=pointer]:
                - generic [aria-hidden] [ref=f2e27]: 
                - generic [aria-hidden] [ref=f2e29]: 
              - generic [aria-hidden] [ref=f2e31] [cursor=pointer]: 
            - listitem [ref=f2e32]:
              - link "Application documents" [ref=f2e33] [cursor=pointer]:
                - /url: https://localhost:4173/dashboard/e2e00000conference0000042/documents
                - generic [aria-hidden] [ref=f2e34]: 
        - generic [ref=f2e36]:
          - generic [ref=f2e37]:
            - button "Help" [ref=f2e38] [cursor=pointer]:
              - generic [ref=f2e39]: 
            - text:  
          - group [ref=f2e40]:
            - generic "Testperson eCe-documents-signer-c" [ref=f2e41] [cursor=pointer]:
              - generic [aria-hidden] [ref=f2e42]: 
    - main [ref=f2e44]:
      - generic [ref=f2e47]:
        - link "Back to overview" [ref=f2e48] [cursor=pointer]:
          - /url: /dashboard/e2e00000conference0000042
          - generic [aria-hidden] [ref=f2e49]: 
          - text: Back to overview
        - heading "Application documents" [level=1] [ref=f2e50]
        - list [ref=f2e51]:
          - listitem [ref=f2e52]:
            - generic [ref=f2e53]: "1"
            - generic [ref=f2e57]:
              - heading "What this is about" [level=2] [ref=f2e60]
              - generic [ref=f2e62]:
                - paragraph [ref=f2e63]: "Before things get going, we need a few signatures from you. For legal reasons some things have to be in writing, such as your consents. Don't worry, we guide you through it step by step: first you check your details, then you read and sign one document after the other, all right here in the app."
                - generic [ref=f2e65]:
                  - paragraph [ref=f2e66]: "Here is what's coming:"
                  - list [ref=f2e67]:
                    - listitem [ref=f2e68]:
                      - generic [ref=f2e69]: "2"
                      - generic [aria-hidden] [ref=f2e70]: 
                      - generic [ref=f2e71]:
                        - generic [ref=f2e72]: Your details
                        - generic [ref=f2e73]: Check your name, birthday and address
                    - listitem [ref=f2e74]:
                      - generic [ref=f2e75]: "3"
                      - generic [aria-hidden] [ref=f2e76]: 
                      - generic [ref=f2e77]:
                        - generic [ref=f2e78]: Legal age
                        - generic [ref=f2e79]: Confirm whether you are of age when the conference starts
                    - listitem [ref=f2e80]:
                      - generic [ref=f2e81]: "4"
                      - generic [aria-hidden] [ref=f2e82]: 
                      - generic [ref=f2e83]:
                        - generic [ref=f2e84]: Verbindliche Anmeldung C
                        - generic [ref=f2e85]: Read, fill in and sign
                    - listitem [ref=f2e86]:
                      - generic [ref=f2e87]: "5"
                      - generic [aria-hidden] [ref=f2e88]: 
                      - generic [ref=f2e89]:
                        - generic [ref=f2e90]: All signed
                        - generic [ref=f2e91]: Everything at a glance, with your PDFs
                - button "Let's start" [active] [ref=f2e93] [cursor=pointer]
  - contentinfo [ref=f2e95]:
    - navigation [ref=f2e96]:
      - link "Home" [ref=f2e97] [cursor=pointer]:
        - /url: /
      - link "User manual" [ref=f2e98] [cursor=pointer]:
        - /url: /en/docs/user-manual/participant/dashboard#documents
      - link "Imprint & Privacy Policy" [ref=f2e99] [cursor=pointer]:
        - /url: https://dmun.de/legal
    - generic [ref=f2e100]:
      - generic [ref=f2e101]:
        - button "English" [pressed] [ref=f2e102] [cursor=pointer]
        - button "Deutsch" [ref=f2e105] [cursor=pointer]
      - 'button "Colour scheme: System" [ref=f2e108] [cursor=pointer]':
        - generic [aria-hidden] [ref=f2e110]: 
      - button "High contrast" [ref=f2e111] [cursor=pointer]:
        - generic [aria-hidden] [ref=f2e112]: 
        - text: High contrast
    - navigation "Social Media" [ref=f2e113]:
      - generic [ref=f2e114]:
        - link "Instagram" [ref=f2e115] [cursor=pointer]:
          - /url: https://www.instagram.com/dmun_ev/
          - generic [aria-hidden] [ref=f2e116]: 
        - link "YouTube" [ref=f2e117] [cursor=pointer]:
          - /url: https://www.youtube.com/user/DeutscheMUNeV
          - generic [aria-hidden] [ref=f2e118]: 
        - link "GitHub" [ref=f2e119] [cursor=pointer]:
          - /url: https://github.com/deutschemodelunitednations
          - generic [aria-hidden] [ref=f2e120]: 
    - generic [ref=f2e121]:
      - paragraph [ref=f2e122]: A service by
      - link [ref=f2e123] [cursor=pointer]:
        - /url: https://dmun.de
        - img "DMUN – Deutsche Model United Nations e.V." [ref=f2e124]
      - paragraph [ref=f2e125]: Copyright © 2024-2026 - All rights reserved by Deutsche Model United Nations e.V.
      - generic [ref=f2e126]:
        - generic [ref=f2e127]:
          - generic [ref=f2e128]: "Version:"
          - generic [ref=f2e129]: nightly
        - generic [ref=f2e130]:
          - generic [ref=f2e131]: "SHA:"
          - generic [ref=f2e132]: unknown
```

# Test source

```ts
  1  | import { test, expect } from '../support/test';
  2  | import { fixedTestUser, loginAs } from '../support/auth';
  3  | import { E2E_DOCUMENTS } from '../seed/documents';
  4  | 
  5  | // Signing application documents in the app (`dashboard/[conferenceId]/documents/`,
  6  | // docs/plans/digital-documents.md): the frame (info, details, age), a document's text
  7  | // with its required field, then its signing step: the answers and the typed name with a drawn signature.
  8  | 
  9  | const d = E2E_DOCUMENTS;
  10 | 
  11 | test('a delegate of age signs the contract in the app', async ({ page }) => {
  12 | 	await loginAs(page, fixedTestUser(d.people.signerC));
  13 | 	await page.goto(`/en/dashboard/${d.conferenceC}/documents`);
  14 | 
  15 | 	await page.getByRole('button', { name: "Let's start" }).click();
> 16 | 	await page.getByRole('button', { name: 'My details are correct' }).click();
     |                                                                     ^ Error: locator.click: Test timeout of 30000ms exceeded.
  17 | 	await page.getByRole('button', { name: "Yes, that's right" }).click();
  18 | 
  19 | 	const fill = page.getByTestId('document-fill');
  20 | 	// the placeholder prints the name from the profile
  21 | 	await expect(fill).toContainText('Sina Signer');
  22 | 
  23 | 	// the required checkbox holds the document back until it is ticked
  24 | 	const next = fill.getByRole('button', { name: 'Next' });
  25 | 	await expect(next).toBeDisabled();
  26 | 	await expect(fill.getByRole('status')).toContainText('1 still open');
  27 | 	await fill.getByLabel('Ich nehme die Bedingungen an.').check();
  28 | 	await expect(next).toBeEnabled();
  29 | 	await next.click();
  30 | 
  31 | 	// signing is a step of its own
  32 | 	const signing = page.getByTestId('document-sign');
  33 | 
  34 | 	const sign = signing.getByRole('button', { name: 'Sign bindingly' });
  35 | 	await expect(sign).toBeDisabled();
  36 | 	// the name comes from the profile, printed under the signature line
  37 | 	await expect(signing.getByTestId('signature-name')).toHaveText('Sina Signer');
  38 | 
  39 | 	const pad = signing.getByTestId('signature-pad');
  40 | 	const box = await pad.boundingBox();
  41 | 	if (!box) throw new Error('the signature pad is not on screen');
  42 | 	await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.6);
  43 | 	await page.mouse.down();
  44 | 	await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.4, { steps: 8 });
  45 | 	await page.mouse.move(box.x + box.width * 0.8, box.y + box.height * 0.6, { steps: 8 });
  46 | 	await page.mouse.up();
  47 | 
  48 | 	await sign.click();
  49 | 	const done = page.getByTestId('documents-done');
  50 | 	await expect(done).toContainText('Verbindliche Anmeldung C');
  51 | 
  52 | 	// everything signed comes as one PDF, once the signature's own is rendered
  53 | 	const pdf = done.getByTestId('signed-documents-pdf');
  54 | 	await expect(pdf).toBeVisible({ timeout: 30_000 });
  55 | 	const download = page.waitForEvent('download');
  56 | 	await pdf.click();
  57 | 	const file = await download;
  58 | 	expect(file.suggestedFilename()).toBe('Application documents - Sina Signer.pdf');
  59 | 	const bytes = await (await file.createReadStream()).toArray();
  60 | 	expect(Buffer.concat(bytes).subarray(0, 5).toString()).toBe('%PDF-');
  61 | });
  62 | 
  63 | test('another name than the profile’s is refused', async ({ page }) => {
  64 | 	await loginAs(page, fixedTestUser(d.people.signerC));
  65 | 	const response = await page.request.post('/api/graphql', {
  66 | 		headers: { 'x-locale': 'en' },
  67 | 		data: {
  68 | 			query: `mutation ($id: ID!, $version: ID!) {
  69 | 				signDocument(documentId: $id, versionId: $version, answers: {}, signerName: "Someone Else") { signedAt }
  70 | 			}`,
  71 | 			variables: { id: d.documents.contractC, version: d.versions.contractC }
  72 | 		}
  73 | 	});
  74 | 	const body = await response.json();
  75 | 	expect(body.errors?.[0]?.extensions?.code).toMatch(/INVALID_INPUT|CONFLICT/);
  76 | });
  77 | 
```