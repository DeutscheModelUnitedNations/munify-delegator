import { defineEnvVars } from '@sveltejs/kit/env';
import { building } from '$app/env';
import { z } from 'zod';
import { oidcRoles } from '#api/services/oidc/oidcRoles';

/** An unset or empty variable counts as not given. */
const unlessEmpty = <T extends z.ZodType<unknown, string | undefined>>(schema: T) =>
	z
		.string()
		.optional()
		.transform((value) => (value === '' ? undefined : value))
		.pipe(schema);

/** A number, `fallback` when unset. */
const numberOr = (fallback: number) =>
	z
		.string()
		.optional()
		.transform((value) => (value === undefined || value === '' ? fallback : Number(value)))
		.pipe(z.number());

/**
 * A variable that must be set when the app runs, but not while SvelteKit analyses it during
 * `vite build`, which happens without the deployment's environment.
 */
const requiredAtRuntime = <T extends z.ZodType<unknown, string | undefined>>({
	schema,
	placeholder
}: {
	schema: T;
	placeholder: string;
}) =>
	z
		.string()
		.optional()
		.transform((value) => (building && value === undefined ? placeholder : value))
		.pipe(schema);

/**
 * Every environment variable the app reads, validated when it starts (or builds). Import them by
 * name from `$app/env/private` (server only) or `$app/env/public` (also the browser).
 * `src/jobs/` validates its own variables in `src/jobs/config.ts`, since it runs outside SvelteKit.
 */
export const variables = defineEnvVars({
	// --- Private ---
	DATABASE_URL: { schema: requiredAtRuntime({ schema: z.string(), placeholder: '' }) },
	/** Connections each app instance may hold open to Postgres at once. */
	DATABASE_POOL_SIZE: {
		schema: numberOr(20).pipe(z.number().int().min(1, 'must be at least 1'))
	},
	NODE_ENV: {
		schema: requiredAtRuntime({
			schema: z.union([z.literal('development'), z.literal('production'), z.literal('test')]),
			placeholder: 'production'
		})
	},
	CERTIFICATE_SECRET: { schema: requiredAtRuntime({ schema: z.string(), placeholder: '' }) },

	OIDC_SCOPES: { schema: requiredAtRuntime({ schema: z.string(), placeholder: '' }) },
	OIDC_CLIENT_SECRET: { schema: z.string().optional() },
	// Where the provider puts its role or group names: a claim name, or a dot path into nested
	// claims (`realm_access.roles`). See `#api/services/oidc/roleClaims.ts`.
	OIDC_ROLE_CLAIM: { schema: z.string().optional() },
	// JSON: which of those names grant an app role, e.g. {"admin":["delegator-admins"]}. A role it
	// leaves out is granted by a name equal to its own.
	OIDC_ROLE_MAP: {
		schema: unlessEmpty(
			z
				.string()
				.transform((value, ctx) => {
					try {
						return JSON.parse(value);
					} catch {
						ctx.addIssue({ code: 'custom', message: 'OIDC_ROLE_MAP is not valid JSON' });
						return z.NEVER;
					}
				})
				.pipe(
					z.partialRecord(
						z.enum(oidcRoles),
						z.union([z.string().transform((name) => [name]), z.array(z.string())])
					)
				)
				.optional()
		)
	},
	// The API resource the sign-in, every refresh and the impersonation's token exchange ask tokens
	// for. With it, Logto issues JWT access tokens that are verified offline; without it, opaque
	// ones, which cost a request to Logto's introspection endpoint on every request.
	OIDC_RESOURCE: { schema: z.string().url().optional() },
	// Machine-to-machine credentials: for the Logto Management API, which issues the subject tokens
	// impersonation exchanges (#api/handlers/user/impersonation), for the link to CHASE
	// (`#api/handlers/chaseLink/linkAuth`) and for the login account in personal data exports
	// (`#api/services/dataExport/identityProvider`). Without them none of these is available.
	OIDC_M2M_CLIENT_ID: { schema: z.string().optional() },
	OIDC_M2M_CLIENT_SECRET: { schema: z.string().optional() },
	// Logto Management API resource indicator (e.g. https://default.logto.app/api)
	OIDC_M2M_RESOURCE: { schema: unlessEmpty(z.string().url().optional()) },

	// The association's privacy policy, linked from the readable report of a personal data export
	// (GDPR Art. 15, `docs/architecture/data-export.md`). Without it the report has no link.
	PRIVACY_POLICY_URL: { schema: unlessEmpty(z.string().url().optional()) },

	// The MCP server for AI assistants (`src/api/mcp/`, served at `/mcp`): its public URL, which is
	// also the API resource (RFC 8707) the provider issues its access tokens for and the audience
	// they are checked against. Unset, the server is off and `/mcp` answers 404.
	MCP_RESOURCE: { schema: unlessEmpty(z.string().url().optional()) },
	// Space-separated scopes the provider defines on that API resource, advertised to MCP clients
	// in the protected resource metadata. Optional.
	MCP_SCOPES: { schema: unlessEmpty(z.string().optional()) },
	// Comma-separated hosts the guide's file import (`importGuideFile`, for AI assistants moving
	// the old guide in) downloads from; `guide.dmun.de,cdn.dmun.de` when unset.
	GUIDE_IMPORT_HOSTS: {
		schema: z
			.string()
			.optional()
			.transform((value) =>
				(value || 'guide.dmun.de,cdn.dmun.de')
					.split(',')
					.map((host) => host.trim().toLowerCase())
					.filter(Boolean)
			)
	},

	// The link to MUNify CHASE (`docs/plans/chase-link.md`), through the OIDC provider both trust:
	// each instance asks it for a token with its machine-to-machine client (OIDC_M2M_CLIENT_ID and
	// OIDC_M2M_CLIENT_SECRET, the client credentials grant) and calls the other with it. The link is
	// on while LINK_REMOTE_URL and LINK_REMOTE_RESOURCE are set. A call is CHASE's when its token
	// grants the `chase` role (OIDC_ROLE_CLAIM / OIDC_ROLE_MAP, or the `chase` scope).
	// Where CHASE is reached, its origin.
	LINK_REMOTE_URL: { schema: unlessEmpty(z.string().url().optional()) },
	// The resource indicator of CHASE's API, which this instance asks its tokens for.
	LINK_REMOTE_RESOURCE: { schema: unlessEmpty(z.string().url().optional()) },
	// The resource indicator CHASE's tokens have to be issued for; OIDC_RESOURCE when unset.
	LINK_RESOURCE: { schema: unlessEmpty(z.string().url().optional()) },

	// Where Slack's Web API is reached, for the team's Slack notifications. Only a test sets it,
	// to a stand-in; the workspaces and their bot tokens are kept in the app, not here.
	SLACK_API_URL: { schema: unlessEmpty(z.string().url().default('https://slack.com/api')) },

	OTEL_SERVICE_NAME: { schema: z.string().default('MUNIFY-DELEGATOR') },
	OTEL_SERVICE_VERSION: { schema: z.string().optional() },
	OTEL_ENDPOINT_URL: { schema: z.string().optional() },
	OTEL_AUTHORIZATION_HEADER: { schema: z.string().optional() },
	// The share of traces kept, 0 to 1 (`#lib/tracing`)
	OTEL_TRACES_SAMPLER_ARG: { schema: numberOr(1).pipe(z.number().min(0).max(1)) },

	// SMTP / Transactional Email Configuration
	SMTP_HOST: { schema: z.string().default('localhost') },
	SMTP_PORT: { schema: numberOr(1025) },
	SMTP_SECURE: {
		schema: z
			.string()
			.default('false')
			.transform((value) => value === 'true')
	},
	SMTP_USER: { schema: z.string().optional() },
	SMTP_PASSWORD: { schema: z.string().optional() },
	SMTP_FROM_ADDRESS: { schema: z.string().email().default('noreply@munify.cloud') },
	SMTP_FROM_NAME: { schema: z.string().default('MUNify Delegator') },

	// The app's public address, for links in what is sent outside a request (a scanner's delivery).
	APP_URL: { schema: unlessEmpty(z.string().url().optional()) },
	/**
	 * Pages of delivered scans each app instance reads at once, each in a process of its own of up to some
	 * 0.7 GB (`docs/architecture/postal-scans.md`). Reading is CPU-bound: about one per spare core.
	 */
	SCAN_READERS: {
		schema: numberOr(2).pipe(z.number().int().min(1, 'must be at least 1').max(16))
	},
	/**
	 * Opens delivered scans also where the system has no Landlock to sandbox that with; without this they
	 * wait in the queue there. Whoever gets a crafted file in may then read the app's secrets.
	 */
	SCANS_WITHOUT_SANDBOX: { schema: unlessEmpty(z.stringbool().default(false)) },

	// Object storage (any S3-compatible service) for every uploaded file. The endpoint names the
	// bucket, path style (`https://s3.example.org/delegator`) or virtual-hosted
	// (`https://delegator.s3.example.org`). Browsers upload to and download from presigned URLs,
	// so they must reach `S3_PUBLIC_ENDPOINT` (by default the same) and the bucket must allow CORS.
	S3_ENDPOINT: {
		schema: requiredAtRuntime({ schema: z.string().url(), placeholder: 'http://localhost/bucket' })
	},
	S3_PUBLIC_ENDPOINT: { schema: unlessEmpty(z.string().url().optional()) },
	S3_ACCESS_KEY_ID: { schema: requiredAtRuntime({ schema: z.string(), placeholder: '' }) },
	S3_SECRET_ACCESS_KEY: { schema: requiredAtRuntime({ schema: z.string(), placeholder: '' }) },
	S3_REGION: { schema: z.string().default('us-east-1') },

	// Distributed pubsub for GraphQL subscriptions. Without it rumble falls back to an in-memory
	// event target, which is fine for a single process but drops events between instances.
	REDIS_URL: { schema: z.string().optional() },

	// Sentry/Bugsink error tracking
	SENTRY_DSN: { schema: unlessEmpty(z.string().url().optional()) },
	SENTRY_SEND_DEFAULT_PII: { schema: z.stringbool().optional() },

	// --- Public ---
	PUBLIC_VERSION: { public: true, schema: z.string().optional() },
	PUBLIC_SHA: { public: true, schema: z.string().optional() },
	PUBLIC_OIDC_AUTHORITY: {
		public: true,
		schema: requiredAtRuntime({ schema: z.string(), placeholder: '' })
	},
	PUBLIC_OIDC_CLIENT_ID: {
		public: true,
		schema: requiredAtRuntime({ schema: z.string(), placeholder: '' })
	},
	PUBLIC_DEFAULT_LOCALE: { public: true, schema: z.string().default('de') },
	PUBLIC_OIDC_ACCOUNT_URL: { public: true, schema: unlessEmpty(z.string().url().optional()) },
	PUBLIC_FEEDBACK_URL: { public: true, schema: z.string().optional() },
	PUBLIC_GLOBAL_USER_NOTES_ACTIVE: {
		public: true,
		schema: unlessEmpty(z.stringbool().default(false))
	},

	PUBLIC_MAX_APPLICATION_TEXT_LENGTH: { public: true, schema: numberOr(1200) },
	PUBLIC_MAX_APPLICATION_SCHOOL_LENGTH: { public: true, schema: numberOr(100) },

	PUBLIC_MAINTENANCE_WINDOW_START: {
		public: true,
		schema: z.iso.datetime({ offset: true }).optional()
	},
	PUBLIC_MAINTENANCE_WINDOW_END: {
		public: true,
		schema: z.iso.datetime({ offset: true }).optional()
	},

	// Sentry/Bugsink error tracking
	PUBLIC_SENTRY_DSN: { public: true, schema: unlessEmpty(z.string().url().optional()) },
	PUBLIC_SENTRY_SEND_DEFAULT_PII: { public: true, schema: z.stringbool().optional() },

	// The external name tag and Länderschild generator the badge downloads link to
	PUBLIC_BADGE_GENERATOR_URL: {
		public: true,
		schema: unlessEmpty(z.string().url().default('https://badges.dmun.de'))
	},

	// Documentation URL (optional) - global link to DELEGATOR app documentation
	PUBLIC_DOCS_URL: { public: true, schema: unlessEmpty(z.string().url().optional()) },

	// Support email for error pages and help requests
	PUBLIC_SUPPORT_EMAIL: { public: true, schema: z.string().email().default('support@dmun.de') },

	// Team organization domain (optional) - warn when inviting emails from other domains
	PUBLIC_TEAM_ORGANIZATION_DOMAIN: { public: true, schema: z.string().optional() }
});
