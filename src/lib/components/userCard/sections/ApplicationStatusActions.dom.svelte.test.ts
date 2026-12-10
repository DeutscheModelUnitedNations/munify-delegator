import { afterEach, describe, expect, test, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import { m } from '#lib/paraglide/messages';

const { confirmDialog } = vi.hoisted(() => ({ confirmDialog: vi.fn() }));

vi.mock('#lib/state/dialogs.svelte.js', () => ({ confirmDialog }));
vi.mock('svelte-sonner', () => ({ toast: { promise: vi.fn() } }));

const { default: ApplicationStatusActions } = await import('./ApplicationStatusActions.svelte');

type Setup = {
	applied: boolean;
	canChange?: boolean;
	acceptsApplications?: boolean;
	registrationStage?: boolean;
};

describe('ApplicationStatusActions', () => {
	let target: HTMLElement;
	let app: ReturnType<typeof mount> | undefined;

	function show({
		applied,
		canChange = true,
		acceptsApplications = true,
		registrationStage = true
	}: Setup) {
		target = document.body.appendChild(document.createElement('div'));
		const setApplied = vi.fn(async () => undefined);
		app = mount(ApplicationStatusActions, {
			target,
			props: { applied, canChange, acceptsApplications, registrationStage, setApplied }
		});
		flushSync();
		return setApplied;
	}

	const button = (label: string) =>
		[...target.querySelectorAll('button')].find((b) => b.textContent?.trim() === label);
	const send = () => button(m.sendApplicationForParticipants());
	const revoke = () => button(m.revokeApplication());

	afterEach(() => {
		if (app) unmount(app);
		target.remove();
		confirmDialog.mockReset();
	});

	test('offers sending an application that is not sent, and sends it once confirmed', async () => {
		confirmDialog.mockResolvedValue(true);
		const setApplied = show({ applied: false });
		expect(revoke()).toBeUndefined();
		send()?.click();
		await vi.waitFor(() => expect(setApplied).toHaveBeenCalledWith(true));
		expect(confirmDialog).toHaveBeenCalledWith(
			expect.objectContaining({ text: m.confirmSendApplicationForParticipants() })
		);
	});

	test('sends nothing when the warning is cancelled', async () => {
		confirmDialog.mockResolvedValue(false);
		const setApplied = show({ applied: false });
		send()?.click();
		await vi.waitFor(() => expect(confirmDialog).toHaveBeenCalled());
		await Promise.resolve();
		expect(setApplied).not.toHaveBeenCalled();
	});

	test('offers revoking a sent application during the registration stage', async () => {
		confirmDialog.mockResolvedValue(true);
		const setApplied = show({ applied: true });
		expect(send()).toBeUndefined();
		revoke()?.click();
		await vi.waitFor(() => expect(setApplied).toHaveBeenCalledWith(false));
	});

	test('offers no sending once the conference takes no more applications', () => {
		show({ applied: false, acceptsApplications: false });
		expect(send()).toBeUndefined();
	});

	test('shows only the state to team members without participant care', () => {
		show({ applied: false, canChange: false });
		expect(send()).toBeUndefined();
		expect(target.textContent).toContain(m.registrationNotCompleted());
	});
});
