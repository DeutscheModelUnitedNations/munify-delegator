import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';
import { paraglideVitePlugin } from '@inlang/paraglide-js';
import tailwindcss from '@tailwindcss/vite';
import { sentrySvelteKit } from '@sentry/sveltekit/vite';
import { sentryVitePlugin } from '@sentry/bundler-plugins/vite';
import { oidcMock } from 'oidc-mock/vite';
import { munifyBrand } from '@deutschemodelunitednations/munify-brand/vite';
import basicSsl from '@vitejs/plugin-basic-ssl';
import { fileURLToPath } from 'node:url';
import type { EnvironmentModuleNode, Plugin } from 'vite';

/** Whether `file` is one of the modules, or imports one of them, directly or transitively. */
function reachesFile(modules: EnvironmentModuleNode[], file: string) {
	const seen = new Set<EnvironmentModuleNode>();
	const queue = [...modules];
	for (let mod = queue.pop(); mod; mod = queue.pop()) {
		if (seen.has(mod)) continue;
		seen.add(mod);
		if (mod.file === file) return true;
		queue.push(...mod.importers);
	}
	return false;
}

/**
 * Rebuilds the rumble instance whenever a module that feeds the GraphQL schema changes in dev.
 *
 * The handlers register their abilities, objects and fields on the singleton `src/api/rumble.ts`
 * creates, once, at module init. Re-running only an edited handler would register it a second
 * time on a builder that has already been built, which rumble rejects. So when a change reaches
 * `src/api/handlers/register.ts` through its importers, `src/api/rumble.ts` is invalidated with it:
 * every importer of rumble (all handlers, `register.ts`, `yoga.ts`) then re-runs against a fresh
 * builder. rumble.ts used to get this by importing `register.ts` itself in dev, which made every
 * handler part of an import cycle.
 */
function rebuildRumbleOnSchemaChange(): Plugin {
	const rumbleFile = fileURLToPath(new URL('./src/api/rumble.ts', import.meta.url));
	const registerFile = fileURLToPath(new URL('./src/api/handlers/register.ts', import.meta.url));

	return {
		name: 'rebuild-rumble-on-schema-change',
		apply: 'serve',
		hotUpdate({ modules }) {
			if (!reachesFile(modules, registerFile)) return;
			const rumble = this.environment.moduleGraph.getModulesByFile(rumbleFile);
			return rumble ? [...modules, ...rumble] : undefined;
		}
	};
}

/**
 * Keeps `@opentelemetry/api` a plain external of the server build. Sentry's plugin redirects it to
 * `@sentry/sveltekit/opentelemetry-api`, its own re-export, so that Kit and Sentry share one copy
 * under pnpm's strict layout; bun's flat one resolves the bare name to that one copy anyway. The
 * redirect would make the runtime image install `@sentry/sveltekit`, and through its peers Kit,
 * Vite and esbuild, where `dependencies` alone are enough (`Dockerfile`). Runs before Sentry's.
 */
function externalOpenTelemetryApi(): Plugin {
	return {
		name: 'external-opentelemetry-api',
		enforce: 'pre',
		apply: 'build',
		resolveId(id, _importer, options) {
			return id === '@opentelemetry/api' && options?.ssr ? { id, external: true } : null;
		}
	};
}

/**
 * Tests that mount a component into the document (`PageBoundary.dom.svelte.test.ts`); they run
 * with the browser build of Svelte. The `.svelte.test.ts` suffix alone keeps a runes test in the
 * unit project, where `browser` is false and the server build answers.
 */
const MOUNTED_COMPONENT_TESTS = 'src/**/*.dom.svelte.{test,spec}.?(c|m)[jt]s?(x)';

const unitTestOptions = {
	environment: 'jsdom',
	// Unit tests live in src/ (and beside the scripts they test). Without this, vitest's default glob
	// also matches the Playwright specs under e2e/, which cannot run outside the Playwright runner
	// (`bun run test:e2e`).
	include: ['src/**/*.{test,spec}.?(c|m)[jt]s?(x)', 'scripts/**/*.test.ts'],
	// vitest blanks CSS, `?raw` imports included; the mails read their colours from the CI's
	css: { include: [/corporate-identity\/dist\/.*\.css/] }
};

/**
 * Gives every built script a debug id, the key Bugsink finds its sourcemap by (CI uploads them
 * from the image, `.github/workflows/ci.yml`). It has to happen inside the build: adapter-node
 * records each asset's size and compresses it afterwards, and a script that grew later was served
 * cut off at the recorded length (v2.1.27). Nothing is uploaded or reported from here.
 */
function debugIds(): Plugin[] {
	return sentryVitePlugin({
		telemetry: false,
		sourcemaps: { disable: 'disable-upload' },
		release: { inject: false, create: false, finalize: false }
	}).map((plugin) => ({ ...plugin, apply: 'build' }) as Plugin);
}

export default defineConfig({
	plugins: [
		debugIds(),
		externalOpenTelemetryApi(),
		sentrySvelteKit({
			autoUploadSourceMaps: false, // We upload manually via CI to Bugsink
			// Tracing is off (Bugsink only takes errors), so the build-time tracing instrumentation has
			// nothing to report. It also inlines the instrumented packages, graphql among them, into
			// the server bundle, where rumble's schema and its client generator then disagree about
			// which graphql they hold and the build fails.
			buildTimeInstrumentation: false
		}),
		tailwindcss(),
		// HTTPS for `vite dev` and `vite preview` (the e2e server), so the browser talks HTTP/2 to
		// them as it does to production. Every live query holds its own server-sent event response,
		// and over plain HTTP/1.1 a browser opens only six connections per host: a page with six of
		// them would queue everything else. The certificate is self-signed, so a browser warns once.
		// `DEV_HTTP=1` serves plain HTTP for tools that refuse it (an MCP client, a linked local CHASE).
		...(process.env.VITEST || process.env.DEV_HTTP ? [] : [basicSsl()]),
		// The local OIDC provider (oidc-mock.yaml). Only runs under `vite dev` and `vite preview`;
		// it has to come before SvelteKit so it can answer the login page itself.
		// a second dev server (another checkout) runs its own mock on another port
		oidcMock({ port: process.env.OIDC_MOCK_PORT ? Number(process.env.OIDC_MOCK_PORT) : undefined }),
		// Favicons, app icons, the web app manifest, iOS launch images and the social card come from
		// the MUNify brand package: `/favicon.ico`, `/apple-touch-icon.png` and `/brand/*`, linked by
		// `BrandHead` in the root layout. Name, colours and icons are the package's; the rest is ours.
		munifyBrand({
			product: 'delegator',
			manifest: {
				description:
					'Bewerbung, Delegationen und Organisation von Model-United-Nations-Konferenzen',
				id: '/',
				lang: 'de',
				scope: '/',
				screenshots: [
					{
						form_factor: 'narrow',
						label: 'Dein Konferenz-Dashboard',
						sizes: '390x844',
						src: '/pwa/screenshots/de/light/phone-dashboard.jpg',
						type: 'image/jpeg'
					},
					{
						form_factor: 'narrow',
						label: 'Der Zeitplan der Konferenz',
						sizes: '390x844',
						src: '/pwa/screenshots/de/light/phone-calendar.jpg',
						type: 'image/jpeg'
					},
					{
						form_factor: 'wide',
						label: 'Dein Konferenz-Dashboard',
						sizes: '1280x800',
						src: '/pwa/screenshots/de/light/desktop-dashboard.jpg',
						type: 'image/jpeg'
					},
					{
						form_factor: 'wide',
						label: 'Die Zuteilung im Team-Bereich',
						sizes: '1280x800',
						src: '/pwa/screenshots/de/light/desktop-assignment.jpg',
						type: 'image/jpeg'
					}
				],
				start_url: '/'
			}
		}),
		rebuildRumbleOnSchemaChange(),
		sveltekit({
			preprocess: vitePreprocess(),
			// The unit tests never read `.env`: CI has none, and a test that passes only with the local
			// one would fail there. A test that needs a variable mocks `$app/env/*`.
			env: { dir: process.env.VITEST ? 'no-env-for-unit-tests' : '.' },
			// In dev the generated env module inlines the values it was given. Sharing the dev server's
			// directory, a test run rewrote it without them and the running server failed with env_invalid.
			outDir: process.env.VITEST ? '.svelte-kit/vitest' : '.svelte-kit',
			compilerOptions: {
				// Components fetch through `client.liveQuery`, which is awaited at the top level of
				// `<script>`. Svelte only allows that in async mode.
				experimental: { async: true }
			},
			experimental: {
				// Remote functions are how the urql client reaches the GraphQL schema during SSR: a
				// relative endpoint URL cannot be fetched from Node, so server-side operations execute
				// the schema in-process instead. See src/api/graphql.remote.ts.
				remoteFunctions: true
			},
			// OpenTelemetry: `src/instrumentation.server.ts` (picked up on its own) sets up the exporter
			// before the app loads, and SvelteKit emits spans for handle, loads and remote functions
			// into it. Both are inert unless OTEL_ENDPOINT_URL is set.
			tracing: { server: true },
			// Tabs that stay on one page notice a release within five minutes (default: an hour), so
			// their next navigation loads the new build (`beforeNavigate` in `src/routes/+layout.svelte`).
			version: { pollInterval: 5 * 60_000 },
			// Absolute links in the server's HTML too. Relative ones (the default) are relative to the
			// URL the page was rendered for: a link the server rendered on `/guide`, still on screen
			// while a slow navigation to `/guide/<page>` was under way, led one level too deep
			// (`/dashboard/dashboard/…`) and to a 404. The app is always served from the root.
			paths: { relative: false },
			// The Content Security Policy of every page (`docs/architecture/security.md`). Enforced: no
			// other site frames the app (it frames itself: the check-in preview), no plugins, no other
			// base URL. The rest is reported only, to `/api/csp-report`, until the reports show what
			// the app really loads; then it moves up into `directives`. SvelteKit adds the nonces.
			csp: {
				mode: 'auto',
				directives: {
					'frame-ancestors': ['self'],
					'object-src': ['none'],
					'base-uri': ['self']
				},
				reportOnly: {
					'default-src': ['self'],
					// zxing's barcode reader is WebAssembly
					'script-src': ['self', 'wasm-unsafe-eval'],
					// Svelte's transitions, maplibre and mermaid set styles inline
					'style-src': ['self', 'unsafe-inline'],
					// the bucket's presigned URLs (S3_PUBLIC_ENDPOINT) and the map's tiles
					'img-src': ['self', 'data:', 'blob:', 'https:'],
					'font-src': ['self', 'data:'],
					// uploads go straight to the bucket; the map loads its style and tiles
					'connect-src': ['self', 'https:'],
					'worker-src': ['self', 'blob:'],
					'media-src': ['self', 'blob:'],
					// the guide's videos
					'frame-src': ['self', 'https://www.youtube-nocookie.com'],
					'form-action': ['self'],
					'report-uri': ['/api/csp-report']
				}
			},
			// The e2e build skips the .gz/.br copies (`PRECOMPRESS=false`, playwright.config.ts): they
			// take a quarter of the build, and `vite preview` serves none of them.
			adapter: adapter({ precompress: process.env.PRECOMPRESS !== 'false' })
		}),
		paraglideVitePlugin({
			project: './project.inlang',
			outdir: './src/lib/paraglide',
			strategy: ['url', 'baseLocale']
		})
	],
	optimizeDeps: {
		// This is a Svelte 5 library whose store lives in a `.svelte.js` runes
		// module. esbuild's dependency pre-bundling can't compile `$state`, which
		// drops exports like `createNativeStore`. Excluding it routes the package
		// through vite-plugin-svelte's compiler instead.
		exclude: ['@deutschemodelunitednations/munify-resolution-editor'],
		// Imported lazily when a tour starts; found only then, it would make Vite re-optimize and
		// reload the page in the middle of the first tour. echarts-gl likewise, when the first 3D
		// chart mounts (`Bar3DChart.svelte`): optimized apart from the echarts the page already
		// runs, its import never settled.
		include: [
			'@deutschemodelunitednations/docs-kit/tour',
			'echarts-gl/lib/chart/bar3D.js',
			'echarts-gl/lib/component/grid3D.js'
		]
	},
	ssr: {
		// The OIDC library needs typebox >= 1.1, but the hoisted copy is the 1.0 one that
		// sveltekit-superforms pins (and superforms breaks on 1.3). Bundling both into the server
		// build resolves the import from inside the library, where its own 1.3 copy lives, while
		// superforms keeps the hoisted one it expects.
		noExternal: ['@m1212e/sveltekit-oidc', 'typebox']
	},
	build: {
		sourcemap: true // Required for Bugsink error tracking
	},
	// The camera's page reader (`#lib/paperScan/camera/pageReader.worker.ts`) loads what it reads with
	// lazily, which a classic worker script cannot
	worker: { format: 'es' },
	test: {
		// Two projects over the same sources: tests of components that are mounted into a document
		// (`*.dom.svelte.test.ts`) resolve Svelte's browser build - its server build has no `mount` -
		// and `$app/env`'s `browser` is true there; everything else runs as before.
		projects: [
			{
				extends: true,
				test: {
					name: 'unit',
					...unitTestOptions,
					exclude: [MOUNTED_COMPONENT_TESTS],
					// the code reader's WebAssembly from node_modules, not a CDN
					setupFiles: ['src/tests/zxingWasm.setup.ts']
				}
			},
			{
				extends: true,
				resolve: { conditions: ['browser'] },
				test: {
					name: 'client',
					...unitTestOptions,
					include: [MOUNTED_COMPONENT_TESTS],
					// svelte-maplibre imports MapLibre's stylesheet, which only Vite (not Node) can load
					server: { deps: { inline: [/svelte-maplibre/, /maplibre-gl/] } }
				}
			}
		],
		coverage: {
			provider: 'v8',
			// Its own directory: vitest empties it on every run, and coverage/ also holds the e2e
			// reports scripts/mergeCoverage.ts combines with this one.
			reportsDirectory: 'coverage/unit',
			// Generated code; scripts/coverageScope.ts leaves the same out of the e2e reports
			exclude: ['src/lib/paraglide/**', 'src/lib/api/rumbleClient/**'],
			reporter: ['text-summary', 'html', 'json']
		}
	}
});
