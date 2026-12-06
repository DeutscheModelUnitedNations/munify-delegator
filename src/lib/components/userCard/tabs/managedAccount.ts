import { client } from '#lib/api/rumbleClient/client';
import { toast } from 'svelte-sonner';
import { m } from '#lib/paraglide/messages';
import { getLocale } from '#lib/paraglide/runtime';

/**
 * The person's login at the identity provider as the account tab shows and changes it
 * (`#api/handlers/accountManagement`). Read from the provider on every call, so not live: the tab
 * asks again after each change.
 */

/** Whether the caller may manage the person's login from this conference. */
export async function fetchCanManageAccount({
	userId,
	conferenceId
}: {
	userId: string;
	conferenceId: string;
}) {
	return Boolean(await client.query.canManageAccount({ __args: { userId, conferenceId } }));
}

export function fetchManagedAccount({
	userId,
	conferenceId,
	revision
}: {
	userId: string;
	conferenceId: string;
	/** Counted up after each change, so the provider is asked again. */
	revision: number;
}) {
	return client.query.managedAccount({
		__args: { userId, conferenceId, revision },
		configured: true,
		username: true,
		email: true,
		hasPassword: true,
		temporaryPasswords: true,
		isSuspended: true,
		lastSignInAt: true,
		createdAt: true,
		factors: {
			id: true,
			type: true,
			name: true,
			agent: true,
			createdAt: true,
			lastUsedAt: true,
			remainingCodes: true
		},
		identities: true,
		ssoIdentities: true,
		signIns: { id: true, key: true, at: true, success: true, device: true }
	});
}

export type ManagedAccount = Awaited<ReturnType<typeof fetchManagedAccount>>;
export type ManagedAccountFactor = NonNullable<ManagedAccount['factors']>[number];
export type ManagedAccountSignIn = NonNullable<ManagedAccount['signIns']>[number];

/** What each change the tab can make needs besides the reason. */
interface ActionData {
	/** `byLink`: the provider cannot make a password expire, so a link to choose one is mailed. */
	resetPassword: { byLink: boolean };
	removeFactor: { factorId: string; label: string };
	unlinkIdentity: { target: string };
	suspend: object;
	unsuspend: object;
	signOut: object;
}

type RequestOf<K extends keyof ActionData> = { kind: K } & ActionData[K];

/** A change the tab can make. */
export type AccountActionRequest = { [K in keyof ActionData]: RequestOf<K> }[keyof ActionData];

const RESULT = {
	complete: true,
	mailSent: true,
	mailError: true,
	resetLinkSent: true,
	temporaryPassword: true
} as const;

interface ActionArgs {
	userId: string;
	conferenceId: string;
	reason: string;
}

const signOut = (base: ActionArgs) =>
	client.mutate.signOutAccountEverywhere({ __args: base, ...RESULT });

/** Every change answers the same. */
type ActionResult = ReturnType<typeof signOut>;

/** Per change: its mutation, and the title and explanation of the confirmation it asks for. */
const ACTIONS: {
	[K in keyof ActionData]: {
		perform: (args: { request: RequestOf<K>; base: ActionArgs }) => ActionResult;
		title: () => string;
		text: (request: RequestOf<K>) => string;
	};
} = {
	resetPassword: {
		perform: ({ request, base }) =>
			client.mutate.resetAccountPassword({
				__args: { ...base, byLink: request.byLink },
				...RESULT
			}),
		title: () => m.accountResetPassword(),
		text: (request) => (request.byLink ? m.accountResetLinkText() : m.accountResetPasswordText())
	},
	removeFactor: {
		perform: ({ request, base }) =>
			client.mutate.removeAccountFactor({
				__args: { ...base, factorId: request.factorId },
				...RESULT
			}),
		title: () => m.accountRemoveFactor(),
		text: (request) => m.accountRemoveFactorText({ factor: request.label })
	},
	unlinkIdentity: {
		perform: ({ request, base }) =>
			client.mutate.unlinkAccountIdentity({
				__args: { ...base, target: request.target },
				...RESULT
			}),
		title: () => m.accountUnlinkIdentity(),
		text: (request) => m.accountUnlinkIdentityText({ provider: request.target })
	},
	suspend: {
		perform: ({ base }) =>
			client.mutate.setAccountSuspended({ __args: { ...base, suspended: true }, ...RESULT }),
		title: () => m.accountSuspend(),
		text: () => m.accountSuspendText()
	},
	unsuspend: {
		perform: ({ base }) =>
			client.mutate.setAccountSuspended({ __args: { ...base, suspended: false }, ...RESULT }),
		title: () => m.accountUnsuspend(),
		text: () => m.accountUnsuspendText()
	},
	signOut: {
		perform: ({ base }) => signOut(base),
		title: () => m.accountSignOutEverywhere(),
		text: () => m.accountSignOutEverywhereText()
	}
};

/**
 * The change last asked for per login, so the next waits for it. Only the browser asks (from a
 * dialog), so this state is one person's.
 */
const pendingChanges = new Map<string, Promise<unknown>>();

/**
 * Makes the change; answers whether the mail went out and the temporary password of a reset.
 * Changes to one login run one after another, also from a dialog closed while saving, so they
 * reach the provider in the order they were asked and the last password answered is the one set.
 */
export function performAccountAction<K extends keyof ActionData>({
	request,
	...base
}: ActionArgs & { request: RequestOf<K> }): Promise<Awaited<ActionResult>> {
	const before = pendingChanges.get(base.userId) ?? Promise.resolve();
	const change = before
		.catch(() => undefined)
		.then(() => ACTIONS[request.kind].perform({ request, base }));
	pendingChanges.set(base.userId, change);
	const settled = () => {
		if (pendingChanges.get(base.userId) === change) pendingChanges.delete(base.userId);
	};
	change.then(settled, settled);
	return change;
}

/** Title and explanation of the confirmation a change asks for. */
export function accountActionText<K extends keyof ActionData>(request: RequestOf<K>) {
	const action = ACTIONS[request.kind];
	return { title: action.title(), text: action.text(request) };
}

const FACTOR_KINDS: Record<string, () => string> = {
	WebAuthn: () => m.passkey(),
	Totp: () => m.authenticatorApp(),
	BackupCode: () => m.backupCodes()
};

/** A second factor in words: the kind, and the passkey's name. */
export function factorText(factor: { type: string; name?: string | null }) {
	const kind = FACTOR_KINDS[factor.type]?.() ?? factor.type;
	return factor.name ? `${kind} „${factor.name}“` : kind;
}

const SIGN_IN_EVENTS: [prefix: string, label: () => string][] = [
	['Interaction.SignIn', () => m.accountEventSignIn()],
	['Interaction.Register', () => m.accountEventRegister()],
	['Interaction.ForgotPassword', () => m.accountEventForgotPassword()]
];

/** What a sign-in log entry was, from the provider's log key. */
export function signInEventLabel(key: string) {
	return SIGN_IN_EVENTS.find(([prefix]) => key.startsWith(prefix))?.[1]() ?? key;
}

const ACTION_KINDS: Record<string, () => string> = {
	PASSWORD_RESET: () => m.accountActionPasswordReset(),
	RESET_LINK_SENT: () => m.accountActionResetLinkSent(),
	FACTOR_REMOVED: () => m.accountActionFactorRemoved(),
	IDENTITY_UNLINKED: () => m.accountActionIdentityUnlinked(),
	SUSPENDED: () => m.accountActionSuspended(),
	UNSUSPENDED: () => m.accountActionUnsuspended(),
	SIGNED_OUT: () => m.accountActionSignedOut()
};

/** What a logged change was; a sign-out the provider stopped halfway did not reach everywhere. */
export function accountActionKindLabel({ kind, complete }: { kind: string; complete: boolean }) {
	if (kind === 'SIGNED_OUT' && !complete) return m.accountActionSignedOutPartly();
	return ACTION_KINDS[kind]?.() ?? kind;
}

/** A temporary password on show, with the number of the change that made it. */
export interface ShownReset {
	seq: number;
	password: string;
	mailed: boolean;
	expires: boolean;
}

/**
 * The temporary password to show once change `seq` finished: a newer password replaces the one
 * shown, while a change without one, or one asked for before the shown one, leaves it (a dialog
 * closed while saving finishes in any order).
 */
export function newerReset(
	shown: ShownReset | null,
	done: {
		seq: number;
		temporaryPassword: string | null | undefined;
		mailSent: boolean;
		complete: boolean;
	}
): ShownReset | null {
	if (!done.temporaryPassword || (shown && shown.seq > done.seq)) return shown;
	return {
		seq: done.seq,
		password: done.temporaryPassword,
		mailed: done.mailSent,
		expires: done.complete
	};
}

/**
 * The request as the dialog shows it: a reset follows the method the account offers now, so after
 * the provider's policy changed (CONFLICT) the reloaded account asks to confirm the other one.
 */
export function withCurrentResetMethod({
	request,
	temporaryPasswords
}: {
	request: AccountActionRequest;
	temporaryPasswords: boolean | null | undefined;
}): AccountActionRequest {
	if (request.kind !== 'resetPassword') return request;
	const byLink = temporaryPasswords === false;
	return request.byLink === byLink ? request : { ...request, byLink };
}

/** Whether the login has a password, in words; the provider may not say. */
export function passwordText(hasPassword: boolean | null | undefined) {
	if (hasPassword === true) return m.accountHasPassword();
	if (hasPassword === false) return m.accountNoPassword();
	return m.accountPasswordUnknown();
}

/** Whether a reason is long enough to send; the API checks it again. */
export const reasonIsValid = (reason: string) => reason.trim().length >= 5;

/** A time of the login in the reader's words, "never" for none. */
export const formatAccountDate = (date: Date | null | undefined) =>
	date
		? date.toLocaleString(getLocale(), { dateStyle: 'medium', timeStyle: 'short' })
		: m.accountNever();

/** Tells the team member the change was made, and whether the mail about it went out. */
export function announceAccountAction(result: {
	complete?: boolean;
	mailSent: boolean;
	mailError?: string | null;
	resetLinkSent?: boolean;
}) {
	if (result.complete === false) toast.warning(m.accountChangePartlyMade());
	if (result.mailSent)
		toast.success(result.resetLinkSent ? m.accountResetLinkSent() : m.accountChangeDone());
	else toast.warning(m.accountChangeMailFailed({ error: result.mailError ?? '' }));
}
