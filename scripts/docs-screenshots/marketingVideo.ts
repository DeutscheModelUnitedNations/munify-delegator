/**
 * The video munify.cloud shows of DELEGATOR: an intro, eight scenes recorded from the running app
 * against the dev seed, and an outro, with music. `bun run docs:screenshots marketing/` records it
 * after the screenshots into the gitignored `marketing-video/<locale>/` (`video.{mp4,webm,jpg}`);
 * the Website screenshots workflow copies it to src/lib/assets/videos/delegator/ in
 * munify-website. The engine in `video/` is the same as munify-chase's.
 *
 * Scenes write, each to what no other scene reads: English is recorded on the seed `run.ts` loads,
 * German on a fresh one (`recordVideos`), so both takes find the same state.
 * The music is cut to its beat: 114.84 BPM, the first downbeat at 1.07 s, so the intro lasts two
 * bars past it and every scene is a whole number of bars (2.09 s).
 */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Browser, BrowserContext, Page } from 'playwright';
import pg from 'pg';
import { seedConferenceId, type ConferenceKey } from '../../src/api/db/seed-dev/plans';
import { composeVideo, outputBase, type Music } from './video/compose';
import { selectByName } from './marketing';
import {
	clickOn,
	now,
	pointAt,
	sceneClock,
	showPointer,
	startRecording,
	stopRecordings,
	typeSlowly
} from './video/recorder';
import {
	segmentsOf,
	viewportOf,
	type Caption,
	type SceneLayout,
	type VideoLocale
} from './video/timeline';
import type { VideoText } from './video/stagePage';
import type { MessageKey, Persona } from './types';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const OUT_DIR = join(ROOT, 'marketing-video');
const FRAMES_DIR = join(ROOT, 'marketing-video', '.frames');
const BRAND = join(ROOT, 'node_modules/@deutschemodelunitednations/munify-brand/assets');
const FONTS = join(ROOT, 'node_modules/@fontsource/outfit/files');

// DOCS_LOCALES narrows the run as for the screenshots; DOCS_VIDEO_SCENES (names, comma
// separated) records only those scenes, for a quick look while working on one
export const VIDEO_LOCALES = (['en', 'de'] as const).filter(
	(locale) => !process.env.DOCS_LOCALES || process.env.DOCS_LOCALES.split(',').includes(locale)
);
/** Scenes to record alone (`DOCS_VIDEO_SCENES=payments,messages`), a preview of the video */
const SCENE_FILTER = process.env.DOCS_VIDEO_SCENES?.split(',');

const MUSIC: Music = {
	file: fileURLToPath(
		new URL('./video/music/happy-beats-business-moves-vol-9.mp3', import.meta.url)
	),
	from: 0,
	gain: -4,
	fadeOut: 3
};
const BAR = (60 / 114.84) * 4;
const bars = (count: number) => Math.round(count * BAR * 1000) / 1000;
const INTRO = Math.round((1.07 + 2 * BAR) * 1000) / 1000;
const OUTRO = 6;
// The hook, fully in, just before the intro gives way to the first scene
const POSTER_AT = INTRO - 0.6;

// The dev server's tools button and value inspector have no place in the video
const VIDEO_CSS = '.fab, .inspect-panel { display: none !important; }';

type Translate = (key: MessageKey) => string;

/** The app's own words in the video's language, so a scene clicks what a reader would */
function translator(locale: VideoLocale): Translate {
	const messages: Record<string, string> = JSON.parse(
		readFileSync(join(ROOT, 'messages', `${locale}.json`), 'utf8')
	);
	return (key) => {
		const text = messages[key];
		if (!text) throw new Error(`No message ${key} in ${locale}`);
		return text;
	};
}

const dashboard = ({ key, page = '' }: { key: ConferenceKey; page?: string }) =>
	`/dashboard/${seedConferenceId(key)}${page}`;
const team = ({ key, page }: { key: ConferenceKey; page: string }) =>
	dashboard({ key, page: `/team/${page}` });

type SceneContext = {
	page: Page;
	phone?: Page;
	t: Translate;
	locale: VideoLocale;
	/** Waits until that many seconds into the scene */
	at: (seconds: number) => Promise<void>;
	/** Milliseconds left until that many seconds into the scene; throws once that has passed */
	left: (seconds: number) => number;
};

type Scene = {
	name: string;
	duration: number;
	layout: SceneLayout;
	caption: Record<VideoLocale, Caption>;
	role: Persona;
	/** A path, or how to find it in the seeded database */
	path: string | (() => Promise<string>);
	/** What participants see on their phone, beside the window */
	phone?: { role: Persona; path: string };
	/** Work before the recording starts */
	prepare?: (ctx: Omit<SceneContext, 'at' | 'left'>) => Promise<void>;
	record: (ctx: SceneContext) => Promise<void>;
};

/** Waits until no spinner is left: lists load their rows after the page */
async function loaded(page: Page) {
	await page
		.waitForFunction(() => document.querySelectorAll('.loading, .skeleton').length === 0, null, {
			timeout: 60_000
		})
		.catch(() => undefined);
}

/** Scrolls smoothly so that `y` px of the page are above the window */
async function scrollTo({ page, y }: { page: Page; y: number }) {
	await page.evaluate((top) => window.scrollTo({ top, behavior: 'smooth' }), y);
}

/** Scrolls smoothly until `selector`'s element sits near the top */
async function scrollToElement({
	page,
	selector,
	offset = 120
}: {
	page: Page;
	selector: string;
	offset?: number;
}) {
	const top = await page
		.locator(selector)
		.first()
		.evaluate((element) => element.getBoundingClientRect().top + window.scrollY);
	await scrollTo({ page, y: Math.max(0, top - offset) });
}

const EDITOR = '[data-tour="paperhub.review.comments"] [contenteditable="true"]';

/** Runs `work` on the docs database (`run.ts` sets DATABASE_URL to it) */
async function withDatabase<T>(work: (client: pg.Client) => Promise<T>) {
	const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
	await client.connect();
	try {
		return await work(client);
	} finally {
		await client.end();
	}
}

/** A submitted position paper of the preparation conference */
async function submittedPaper() {
	const rows = await withDatabase(async (client) => {
		const { rows } = await client.query<{ id: string }>(
			`select p.id from paper p
				join committee_agenda_item a on a.id = p.agenda_item_id
				join committee c on c.id = a.committee_id
				where c.conference_id = $1 and p.status = 'SUBMITTED' and p.type = 'POSITION_PAPER'
				order by p.id`,
			[seedConferenceId('preparation')]
		);
		return rows;
	});
	const [paper] = rows;
	if (!paper) throw new Error('The seed has no submitted position paper to review');
	return paper.id;
}

/** The check-in scene's entrance session gone, with its scans, so a retried scene starts afresh */
async function forgetEntranceSession() {
	await withDatabase(async (client) => {
		const sessions = `select id from attendance_session where conference_id = $1 and occasion in ($2, $3)`;
		const values = [seedConferenceId('active'), 'Entrance, day 1', 'Einlass, Tag 1'];
		await client.query(`delete from attendance_entry where session_id in (${sessions})`, values);
		await client.query(`delete from attendance_session where id in (${sessions})`, values);
	});
}

/** The delegate's chat with participant care, in the chat list */
const careChat = ({ phone, t }: { phone: Page; t: Translate }) =>
	phone
		.locator('a, button')
		.filter({ hasText: t('chatInboxParticipantCare') })
		.first();

const SCENES: Scene[] = [
	{
		name: 'apply',
		duration: bars(5),
		layout: 'window',
		caption: {
			en: {
				title: 'Registration',
				text: 'Delegations sign up together, wish for roles and apply when everything is complete.'
			},
			de: {
				title: 'Anmeldung',
				text: 'Delegationen melden sich gemeinsam an, wünschen sich Rollen und bewerben sich, sobald alles vollständig ist.'
			}
		},
		role: 'dev-reg-head-ready',
		path: dashboard('registration'),
		prepare: async ({ page, t }) => {
			await loaded(page);
			await page.getByRole('button', { name: t('completeSignupButton') }).waitFor();
		},
		record: async ({ page, t, at }) => {
			await at(0.6);
			await scrollToElement({
				page,
				selector: `button:has-text("${t('completeSignupButton')}")`,
				offset: 420
			});
			await at(2.8);
			await clickOn({
				page,
				target: page.getByRole('button', { name: t('completeSignupButton') })
			});
			// A confirmation, where the app asks for one
			await at(5.2);
			const confirm = page.locator('dialog[open] .btn-primary, .modal-open .btn-primary').last();
			if (await confirm.isVisible().catch(() => false)) await clickOn({ page, target: confirm });
			await at(7.4);
			await scrollTo({ page, y: 0 });
		}
	},
	{
		name: 'sighting',
		duration: bars(5),
		layout: 'window',
		caption: {
			en: {
				title: 'Reviewing applications',
				text: 'The team goes through every application with its wishes and rates it.'
			},
			de: {
				title: 'Bewerbungen sichten',
				text: 'Das Team geht jede Bewerbung mit ihren Wünschen durch und bewertet sie.'
			}
		},
		role: 'dev-team-care',
		path: team({ key: 'closed', page: 'assignment/sighting' }),
		prepare: async ({ page }) => loaded(page),
		record: async ({ page, at }) => {
			const stars = page.locator(
				'[data-tour="team.assignmentSighting.review"] [role="group"] button'
			);
			await at(0.8);
			await clickOn({ page, target: stars.nth(3) });
			await at(2.6);
			await page.keyboard.press('ArrowRight');
			await at(4.6);
			await clickOn({ page, target: stars.nth(4) });
			await at(6.4);
			await page.keyboard.press('ArrowRight');
			await at(8.4);
			await pointAt({ page, target: stars.nth(2) });
		}
	},
	{
		name: 'seat-planning',
		duration: bars(4),
		layout: 'window',
		caption: {
			en: {
				title: 'Seat planning',
				text: 'Which country sits in which committee, with the balance of the regions in view.'
			},
			de: {
				title: 'Sitzplanung',
				text: 'Welches Land in welchem Gremium sitzt, mit dem Gleichgewicht der Regionen im Blick.'
			}
		},
		role: 'dev-team-content-lead',
		path: team({ key: 'preparation', page: 'seat-planning' }),
		prepare: async ({ page }) => loaded(page),
		record: async ({ page, at }) => {
			const rows = [0, 2, 4];
			const box = ({ row, column }: { row: number; column: number }) =>
				page.locator('table tbody tr').nth(row).locator('td.text-center button').nth(column);
			await at(0.8);
			await clickOn({ page, target: box({ row: rows[0], column: 0 }) });
			await at(2.6);
			await clickOn({ page, target: box({ row: rows[1], column: 1 }) });
			await at(4.4);
			await clickOn({ page, target: box({ row: rows[2], column: 0 }) });
		}
	},
	{
		name: 'committee-assignment',
		duration: bars(4),
		layout: 'window+phone',
		caption: {
			en: {
				title: 'Committees for the delegation',
				text: 'The head delegate gives every member a committee, on any device.'
			},
			de: {
				title: 'Gremien für die Delegation',
				text: 'Die Delegationsleitung gibt jedem Mitglied ein Gremium, auf jedem Gerät.'
			}
		},
		role: 'dev-team-care',
		path: team({ key: 'preparation', page: 'participants' }),
		phone: {
			role: 'dev-head-delegate',
			path: dashboard({ key: 'preparation', page: '/committee-assignment' })
		},
		prepare: async ({ page, phone }) => {
			await loaded(page);
			if (phone) await loaded(phone);
		},
		record: async ({ phone, t, at }) => {
			if (!phone) return;
			const free = phone.locator('button:not([disabled])', { hasText: /^\s*MRR\s*$/ }).last();
			await at(1.0);
			await clickOn({ page: phone, target: free });
			await at(3.4);
			await clickOn({
				page: phone,
				target: phone.getByRole('button', { name: t('save'), exact: true }).last()
			});
		}
	},
	{
		name: 'paper-review',
		duration: bars(7),
		layout: 'window',
		caption: {
			en: {
				title: 'Papers and reviews',
				text: 'Delegations hand in their papers, the team reviews them and answers right on the paper.'
			},
			de: {
				title: 'Papiere und Korrekturen',
				text: 'Delegationen reichen ihre Papiere ein, das Team korrigiert sie und antwortet direkt am Papier.'
			}
		},
		role: 'dev-team-reviewer',
		path: async () =>
			dashboard({ key: 'preparation', page: `/paperhub/${await submittedPaper()}` }),
		prepare: async ({ page }) => {
			await loaded(page);
			await page.locator(EDITOR).waitFor({ timeout: 60_000 });
		},
		record: async ({ page, t, locale, at }) => {
			await at(0.8);
			await scrollTo({ page, y: 260 });
			await at(3.4);
			await scrollToElement({ page, selector: EDITOR, offset: 360 });
			await at(5.0);
			const editor = page.locator(EDITOR);
			await clickOn({ page, target: editor });
			await typeSlowly({
				page,
				text:
					locale === 'en'
						? 'A clear position, well argued. Next time, name your sources.'
						: 'Eine klare Position, gut begründet. Nennt beim nächsten Mal eure Quellen.'
			});
			await at(10.4);
			await clickOn({
				page,
				target: page
					.locator('[data-tour="paperhub.review"]')
					.getByText(t('paperStatusAccepted'), { exact: true })
					.first()
			});
			await at(12.0);
			await clickOn({ page, target: page.getByRole('button', { name: t('submitReview') }) });
		}
	},
	{
		name: 'payments',
		duration: bars(5),
		layout: 'window',
		caption: {
			en: {
				title: 'Payments',
				text: 'Bank transfers are matched to their reference, the team settles what is left.'
			},
			de: {
				title: 'Zahlungen',
				text: 'Überweisungen werden ihrem Verwendungszweck zugeordnet, den Rest klärt das Team.'
			}
		},
		role: 'dev-team-care',
		path: team({ key: 'preparation', page: 'payments' }),
		prepare: async ({ page }) => loaded(page),
		record: async ({ page, at }) => {
			const card = page.locator('[data-tour="team.payments.case"], article, .card').filter({
				has: page.locator('input[type="checkbox"]')
			});
			await at(0.6);
			await scrollToElement({ page, selector: 'h2, h3', offset: 60 });
			await at(2.6);
			await clickOn({ page, target: card.first().locator('input[type="checkbox"]').first() });
			await at(5.0);
			await clickOn({
				page,
				target: card.first().locator('button.btn-primary, button.btn-success').first()
			});
		}
	},
	{
		name: 'messages',
		duration: bars(6),
		layout: 'window+phone',
		caption: {
			en: {
				title: 'Messages',
				text: 'Participants write to the team from their phone, the team reads it in its inbox.'
			},
			de: {
				title: 'Nachrichten',
				text: 'Teilnehmende schreiben dem Team vom Handy, das Team liest es in seinem Postfach.'
			}
		},
		role: 'dev-team-care',
		path: team({ key: 'preparation', page: 'messages' }),
		phone: { role: 'dev-delegate', path: dashboard({ key: 'preparation', page: '/messages' }) },
		prepare: async ({ page, phone, t }) => {
			await loaded(page);
			if (!phone) return;
			await loaded(phone);
			// The list answers clicks once it is hydrated, which takes a moment on a cold page
			await careChat({ phone, t }).click({ trial: true, timeout: 60_000 });
			await phone.waitForTimeout(3000);
		},
		record: async ({ page, phone, t, locale, at }) => {
			if (!phone) return;
			await at(0.6);
			await clickOn({ page: phone, target: careChat({ phone, t }) });
			await at(2.0);
			const input = phone.getByPlaceholder(t('chatWritePlaceholder'));
			await clickOn({ page: phone, target: input });
			await typeSlowly({
				page: phone,
				text:
					locale === 'en'
						? 'Can we bring our own flag?'
						: 'Dürfen wir eine eigene Flagge mitbringen?'
			});
			await at(6.6);
			await clickOn({ page: phone, target: phone.getByRole('button', { name: t('chatSend') }) });
			await at(8.4);
			await clickOn({
				page,
				target: page
					.locator('a, button')
					.filter({ hasText: /Delegierter|Delegate/ })
					.first()
			});
		}
	},
	{
		name: 'check-in',
		duration: bars(6),
		layout: 'window+phone',
		caption: {
			en: {
				title: 'Entrance check',
				text: 'At the door the team scans the ticket and sees at once whether everything is done.'
			},
			de: {
				title: 'Einlasskontrolle',
				text: 'Am Einlass scannt das Team das Ticket und sieht sofort, ob alles erledigt ist.'
			}
		},
		role: 'dev-team-care',
		path: team({ key: 'active', page: 'attendance' }),
		phone: { role: 'dev-delegate', path: dashboard({ key: 'active', page: '/check-in' }) },
		// fallow-ignore-next-line complexity -- drives a running app in a browser; only a recording run (docs:screenshots marketing/) exercises it
		prepare: async ({ page, phone, locale }) => {
			await forgetEntranceSession();
			// An entrance session, started as the team would before the doors open
			const result = await page.request.post('/api/graphql', {
				headers: { 'x-locale': locale },
				data: {
					query: `mutation ($id: ID!, $c: ID!, $o: String!) {
						startAttendanceSession(id: $id, conferenceId: $c, occasion: $o, mode: CHECK) { id }
					}`,
					variables: {
						id: crypto.randomUUID(),
						c: seedConferenceId('active'),
						o: locale === 'en' ? 'Entrance, day 1' : 'Einlass, Tag 1'
					}
				}
			});
			const body = await result.json();
			if (body.errors) throw new Error(JSON.stringify(body.errors));
			await page.reload();
			await page.addStyleTag({ content: VIDEO_CSS });
			await loaded(page);
			// The seed's urgent alarm drill would cover the top of both: dismissed, as read
			for (const view of [page, phone]) {
				const dismiss = view?.locator('[data-testid="urgent-announcement-bar"] button').first();
				if (dismiss && (await dismiss.isVisible({ timeout: 5000 }).catch(() => false))) {
					await dismiss.click();
				}
			}
		},
		record: async ({ page, t, at, left }) => {
			await at(0.6);
			await clickOn({
				page,
				target: page.getByRole('button', { name: /^(Join|Beitreten)$/ }).first()
			});
			await at(2.6);
			const input = page.getByPlaceholder(t('enterPostalRegistrationCode'));
			await clickOn({ page, target: input });
			await typeSlowly({ page, text: 'David Delegierter' });
			await at(5.4);
			await page.keyboard.press('Enter');
			await at(8.0);
			// The check's result, named after the person's identity check: its main action records
			// them. It must be there two seconds before the scene ends, so the click and its outcome
			// are seen; a take without it fails rather than end on the empty scanner
			const result = page.getByRole('region', { name: t('identityCheck') });
			const record = result.locator('footer').locator('button.btn-primary, button.btn-success');
			await record.first().waitFor({ state: 'visible', timeout: left(bars(6) - 2) });
			await clickOn({ page, target: record.first() });
			// The click and a moment of its outcome are inside the scene
			left(bars(6) - 0.5);
		}
	}
];

const TEXT: Record<VideoLocale, Omit<VideoText, 'captions'>> = {
	en: {
		hook: 'Your conference, organised.',
		outro: [
			'delegator.munify.cloud',
			'Open source by Deutsche Model United Nations e.V.',
			'Music: Sascha Ende, ende.app (CC BY 4.0)'
		]
	},
	de: {
		hook: 'Deine Konferenz, organisiert.',
		outro: [
			'delegator.munify.cloud',
			'Quelloffen von Deutsche Model United Nations e.V.',
			'Musik: Sascha Ende, ende.app (CC BY 4.0)'
		]
	}
};

type RecordOptions = {
	browser: Browser;
	baseUrl: string;
	locale: VideoLocale;
	login: (input: { page: Page; baseUrl: string; role: Persona }) => Promise<void>;
};

/** Signs every persona `scenes` use in once */
async function signIn({ options, scenes }: { options: RecordOptions; scenes: Scene[] }) {
	const states = new Map<Persona, Awaited<ReturnType<BrowserContext['storageState']>>>();
	const roles = new Set(scenes.flatMap((scene) => [scene.role, scene.phone?.role ?? scene.role]));
	for (const role of roles) {
		const context = await options.browser.newContext({ ignoreHTTPSErrors: true });
		try {
			const page = await context.newPage();
			await options.login({ page, baseUrl: options.baseUrl, role });
			states.set(role, await context.storageState());
		} finally {
			await context.close().catch(() => undefined);
		}
	}
	return states;
}

type States = Awaited<ReturnType<typeof signIn>>;

/** Records one scene in one locale: its window, and its phone if it has one */
// fallow-ignore-next-line complexity -- drives a running app in a browser; only a recording run (docs:screenshots marketing/) exercises it
async function recordScene({
	scene,
	options,
	states
}: {
	scene: Scene;
	options: RecordOptions;
	states: States;
}) {
	const t = translator(options.locale);
	const prefix = options.locale === 'de' ? '' : `/${options.locale}`;
	const contexts: BrowserContext[] = [];
	const open = async ({
		role,
		path,
		device
	}: {
		role: Persona;
		path: string;
		device: 'window' | 'phone';
	}) => {
		const context = await options.browser.newContext({
			storageState: states.get(role),
			viewport: viewportOf({ layout: scene.layout, device }),
			colorScheme: 'light',
			locale: options.locale,
			ignoreHTTPSErrors: true,
			baseURL: options.baseUrl
		});
		await showPointer(context);
		contexts.push(context);
		const page = await context.newPage();
		await page.goto(`${options.baseUrl}${prefix}${path}`, {
			waitUntil: 'domcontentloaded',
			timeout: 120_000
		});
		await page.addStyleTag({ content: VIDEO_CSS });
		await page.waitForFunction(
			() => (document.querySelector('main')?.textContent?.trim().length ?? 0) > 0,
			null,
			{ timeout: 90_000 }
		);
		return page;
	};
	// Every context closes, also when one fails; none hides the scene's own error
	const closeAll = async () => {
		const results = await Promise.allSettled(contexts.map((context) => context.close()));
		const failed = results.find(
			(result): result is PromiseRejectedResult => result.status === 'rejected'
		);
		if (failed) throw failed.reason;
	};
	let recording: Awaited<ReturnType<typeof stopRecordings>>;
	try {
		const path = typeof scene.path === 'string' ? scene.path : await scene.path();
		const page = await open({ role: scene.role, path, device: 'window' });
		const phone = scene.phone
			? await open({ role: scene.phone.role, path: scene.phone.path, device: 'phone' })
			: undefined;
		await scene.prepare?.({ page, phone, t, locale: options.locale });
		await page.waitForTimeout(2500);

		const dir = join(FRAMES_DIR, options.locale, scene.name);
		await rm(dir, { recursive: true, force: true });
		const window = await startRecording({ page, dir: join(dir, 'window') });
		let phoneRecorder: Awaited<ReturnType<typeof startRecording>> | undefined;
		let startedAt = now();
		try {
			phoneRecorder = phone
				? await startRecording({ page: phone, dir: join(dir, 'phone') })
				: undefined;
			startedAt = now();
			const { at } = sceneClock({ page, startedAt });
			const left = (seconds: number) => {
				const ms = (startedAt + seconds - now()) * 1000;
				if (ms <= 0) throw new Error(`${scene.name} missed its mark at ${seconds} s`);
				return ms;
			};
			await scene.record({ page, phone, t, locale: options.locale, at, left });
			await at(scene.duration + 0.3);
		} catch (error) {
			// Every recorder stops, its writes done, before the error reaches whoever retries
			await stopRecordings({ window, phone: phoneRecorder, from: startedAt }).catch(
				() => undefined
			);
			throw error;
		}
		recording = await stopRecordings({ window, phone: phoneRecorder, from: startedAt });
	} catch (error) {
		await closeAll().catch(() => undefined);
		throw error;
	}
	await closeAll();
	return recording;
}

/** Records `scenes` in `locale` and composes the video; the raw frames go either way */
async function recordVideo({ options, scenes }: { options: RecordOptions; scenes: Scene[] }) {
	try {
		await recordAndCompose({ options, scenes });
	} finally {
		// A failing cleanup must not hide the recording's own error
		await rm(join(FRAMES_DIR, options.locale), { recursive: true, force: true }).catch(
			() => undefined
		);
	}
	console.info(`composed the video (${options.locale})`);
}

async function recordAndCompose({ options, scenes }: { options: RecordOptions; scenes: Scene[] }) {
	const states = await signIn({ options, scenes });
	const recordings = [];
	for (const scene of scenes) {
		recordings.push(await recordScene({ scene, options, states }));
		console.info(`recorded video scene ${scene.name} (${options.locale})`);
	}
	await composeVideo({
		browser: options.browser,
		segments: segmentsOf({ intro: INTRO, scenes, outro: OUTRO }),
		layouts: scenes.map((scene) => scene.layout),
		text: {
			...TEXT[options.locale],
			captions: scenes.map((scene) => scene.caption[options.locale])
		},
		recordings,
		logo: join(BRAND, 'delegator/horizontal-white.svg'),
		fonts: {
			light: join(FONTS, 'outfit-latin-300-normal.woff2'),
			regular: join(FONTS, 'outfit-latin-400-normal.woff2'),
			semibold: join(FONTS, 'outfit-latin-600-normal.woff2')
		},
		music: MUSIC,
		posterAt: POSTER_AT,
		// A preview never replaces the video the website workflow copies
		base: outputBase({
			dir: SCENE_FILTER ? join(OUT_DIR, 'preview') : OUT_DIR,
			locale: options.locale
		})
	});
}

/** A fresh small seed, as `run.ts` loads it, for the next language's take */
function reseed() {
	const result = spawnSync('bun', ['run', 'db:seed:dev:small'], {
		cwd: ROOT,
		env: process.env,
		stdio: 'ignore'
	});
	if (result.status !== 0) throw new Error('Seeding the docs database again failed');
}

/** Records the video in every language, each on its own seed, answering what failed */
export async function recordVideos(options: Omit<RecordOptions, 'locale'>) {
	// Checked once, before any take: an unknown scene name must not cost a second seed
	const scenes = selectByName({ items: SCENES, names: SCENE_FILTER });
	const failures: string[] = [];
	for (const [index, locale] of VIDEO_LOCALES.entries()) {
		try {
			if (index > 0) reseed();
			await recordVideo({ options: { ...options, locale }, scenes });
		} catch (error) {
			failures.push(`video (${locale}): ${String(error)}`);
		}
	}
	return failures;
}
