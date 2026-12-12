# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: announcements/announcements.spec.ts >> an announcement is duplicated as a draft, archived and deleted
- Location: e2e/announcements/announcements.spec.ts:379:1

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator:  getByTestId('announcement-row').filter({ has: getByRole('heading', { name: 'Willkommen zur Konferenz (Kopie)', exact: true }) }).getByTestId('announcement-state')
Expected: "Archiviert"
Received: " Entwurf"
Timeout:  5000ms

Call log:
  - Expect "toHaveText" getByTestId('announcement-row').filter({ has: getByRole('heading', { name: 'Willkommen zur Konferenz (Kopie)', exact: true }) }).getByTestId('announcement-state') with timeout 5000ms
  - waiting for getByTestId('announcement-row').filter({ has: getByRole('heading', { name: 'Willkommen zur Konferenz (Kopie)', exact: true }) }).getByTestId('announcement-state')
    14 × locator resolved to <span data-testid="announcement-state" class="badge badge-sm gap-1 badge-ghost svelte-364vku">…</span>
       - unexpected value " Entwurf"

```

```yaml
- text: Entwurf
```

# Test source

```ts
  292 | 	await expect(row(carePage, URGENT).getByTestId('announcement-state')).toHaveText(
  293 | 		'Veröffentlicht'
  294 | 	);
  295 | 
  296 | 	// live, without a reload
  297 | 	await expect(bar).toContainText(URGENT);
  298 | 	await expect(card(bertPage, URGENT)).toContainText('Linie 4');
  299 | 
  300 | 	// the bar follows him to other pages and leads to the announcement
  301 | 	await bertPage.goto(`${DASHBOARD}/payment`);
  302 | 	// A click on the server's link while the page still hydrated took the router into Svelte's
  303 | 	// half-hydrated boundaries, which failed with "Internal Error".
  304 | 	await waitForHydration(bertPage);
  305 | 	await expect(bertPage.getByTestId('urgent-announcement-bar')).toContainText(URGENT);
  306 | 	await bertPage
  307 | 		.getByTestId('urgent-announcement-bar')
  308 | 		.getByRole('link', { name: 'Lesen' })
  309 | 		.click();
  310 | 	await expect(bertPage).toHaveURL(/\/announcements#announcement-/);
  311 | 	await expect(card(bertPage, URGENT)).toBeVisible();
  312 | 
  313 | 	// the pages cross-fade after a navigation, and a click landing in the fade is lost
  314 | 	const shown = bertPage.getByTestId('urgent-announcement-bar');
  315 | 	await expect(async () => {
  316 | 		if (await shown.isVisible())
  317 | 			await shown
  318 | 				.getByRole('button', { name: 'Als gelesen markieren und ausblenden' })
  319 | 				.click({ timeout: 2000 });
  320 | 		await expect(shown).toBeHidden({ timeout: 2000 });
  321 | 	}).toPass();
  322 | 	await expect(card(bertPage, URGENT)).not.toContainText('Neu');
  323 | 
  324 | 	const annaPage = await signedIn(browser, { id: anna.id, startUrl: FEED });
  325 | 	expect(await feedTitles(annaPage)).not.toContain(URGENT);
  326 | 	await expect(annaPage.getByTestId('urgent-announcement-bar')).toBeHidden();
  327 | });
  328 | 
  329 | test('a scheduled announcement stays hidden until its time', async ({ browser }) => {
  330 | 	const carePage = await signedIn(browser, { id: care.id, startUrl: TEAM });
  331 | 	await row(carePage, titles.draft.title).getByTestId('announcement-publish').click();
  332 | 	const dialog = carePage.getByTestId('publish-dialog');
  333 | 	await dialog.getByLabel('Zu einem späteren Zeitpunkt').check();
  334 | 	// no time yet, or one that is over, cannot be scheduled
  335 | 	await expect(carePage.getByTestId('publish-confirm')).toBeDisabled();
  336 | 	await dialog.getByLabel('Zeitpunkt der Veröffentlichung').fill('2020-01-01T10:00');
  337 | 	await expect(carePage.getByTestId('publish-confirm')).toBeDisabled();
  338 | 	await dialog.getByLabel('Zeitpunkt der Veröffentlichung').fill('2099-01-01T10:00');
  339 | 	await expect(carePage.getByTestId('publish-confirm')).toHaveText(/Veröffentlichung planen/);
  340 | 	await carePage.getByTestId('publish-confirm').click();
  341 | 
  342 | 	const scheduled = row(carePage, titles.draft.title);
  343 | 	// the row changes once the server saved it, which takes seconds on a busy runner
  344 | 	await expect(scheduled.getByTestId('announcement-state')).toHaveText('Geplant', {
  345 | 		timeout: 15_000
  346 | 	});
  347 | 	await expect(scheduled).toContainText('geplant für');
  348 | 
  349 | 	const annaPage = await signedIn(browser, { id: anna.id, startUrl: FEED });
  350 | 	expect(await feedTitles(annaPage)).not.toContain(titles.draft.title);
  351 | });
  352 | 
  353 | test('a change to a published announcement shows as an update, and taking it back removes it', async ({
  354 | 	browser
  355 | }) => {
  356 | 	const annaPage = await signedIn(browser, { id: anna.id, startUrl: FEED });
  357 | 	await expect(card(annaPage, titles.gv.title)).toBeVisible();
  358 | 
  359 | 	const carePage = await signedIn(browser, { id: care.id, startUrl: TEAM });
  360 | 	await row(carePage, titles.gv.title).getByTestId('announcement-edit').click();
  361 | 	await carePage
  362 | 		.getByTestId('announcement-body')
  363 | 		.fill('Die Generalversammlung tagt ab morgen im **Audimax**.');
  364 | 	await carePage.getByTestId('announcement-save').click();
  365 | 	await expect(carePage.getByTestId('announcement-editor')).toBeHidden();
  366 | 	await expect(row(carePage, titles.gv.title)).toContainText('aktualisiert am');
  367 | 
  368 | 	// live for the reader
  369 | 	await expect(card(annaPage, titles.gv.title)).toContainText('Audimax');
  370 | 	await expect(card(annaPage, titles.gv.title)).toContainText('aktualisiert am');
  371 | 
  372 | 	await fromMenu(row(carePage, titles.gv.title), 'withdraw');
  373 | 	await expect(row(carePage, titles.gv.title).getByTestId('announcement-state')).toHaveText(
  374 | 		'Entwurf'
  375 | 	);
  376 | 	await expect(card(annaPage, titles.gv.title)).toBeHidden();
  377 | });
  378 | 
  379 | test('an announcement is duplicated as a draft, archived and deleted', async ({ page }) => {
  380 | 	await loginAs(page, fixedTestUser(care.id, fixture.claims(care.id)), { startUrl: TEAM });
  381 | 	const copy = `${titles.welcome.title} (Kopie)`;
  382 | 	const before = await rows(page).count();
  383 | 
  384 | 	await fromMenu(row(page, titles.welcome.title), 'duplicate');
  385 | 	// the copy is listed once the server made it, which takes seconds on a busy runner
  386 | 	await expect(rows(page)).toHaveCount(before + 1, { timeout: 15_000 });
  387 | 	await expect(row(page, copy).getByTestId('announcement-state')).toHaveText('Entwurf');
  388 | 	// the copy keeps the audience
  389 | 	await expect(row(page, copy)).toContainText('Alle Teilnehmenden');
  390 | 
  391 | 	await fromMenu(row(page, copy), 'archive');
> 392 | 	await expect(row(page, copy).getByTestId('announcement-state')).toHaveText('Archiviert');
      |                                                                  ^ Error: expect(locator).toHaveText(expected) failed
  393 | 
  394 | 	await fromMenu(row(page, copy), 'delete');
  395 | 	// deleting asks in the app's own confirm dialog
  396 | 	await page.getByRole('alertdialog').locator('button[type="submit"]').click();
  397 | 	await expect(rows(page)).toHaveCount(before);
  398 | 	await expect(row(page, copy)).toHaveCount(0);
  399 | });
  400 | 
  401 | test('a team member without a content role reads the team feed but cannot open the editor', async ({
  402 | 	page
  403 | }) => {
  404 | 	await loginAs(page, fixedTestUser(member.id, fixture.claims(member.id)), { startUrl: DASHBOARD });
  405 | 	await expect(card(page, titles.team.title)).toBeVisible();
  406 | 	// the team guard answers a page the role may not open with a 403
  407 | 	const response = await page.goto(TEAM);
  408 | 	expect(response?.status()).toBe(403);
  409 | });
  410 | 
  411 | test('the announcements have no serious accessibility violations in high contrast', async ({
  412 | 	page
  413 | }) => {
  414 | 	await page.addInitScript(() => localStorage.setItem('contrast', 'more'));
  415 | 	await loginAs(page, fixedTestUser(supervisor.id, fixture.claims(supervisor.id)), {
  416 | 		startUrl: FEED
  417 | 	});
  418 | 	await expect(cards(page).first()).toBeVisible();
  419 | 
  420 | 	const { violations } = await new AxeBuilder({ page })
  421 | 		.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
  422 | 		// what only `vite dev` mounts (E2E_SERVER=dev)
  423 | 		.exclude('.inspect-panel')
  424 | 		.exclude('[data-dev-tools]')
  425 | 		.analyze();
  426 | 	expect(
  427 | 		violations
  428 | 			.filter((violation) => violation.impact === 'serious' || violation.impact === 'critical')
  429 | 			.flatMap((violation) =>
  430 | 				violation.nodes.map((node) => `${violation.id}: ${node.target.join(' ')}`)
  431 | 			)
  432 | 	).toEqual([]);
  433 | });
  434 | 
```