<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { m } from '#lib/paraglide/messages';
	import ActionModal from '#lib/components/ActionModal.svelte';
	import { errorToastMessage } from '#lib/utils/toast';
	import {
		accountActionText,
		announceAccountAction,
		performAccountAction,
		reasonIsValid,
		type AccountActionRequest
	} from './managedAccount';

	/** Asks for the reason of a change to the login, then makes it. */
	interface Props {
		request: AccountActionRequest;
		userId: string;
		conferenceId: string;
		/** After the change, with the temporary password of a reset and whether it was mailed. */
		onDone: (done: {
			request: AccountActionRequest;
			temporaryPassword: string | null | undefined;
			mailSent: boolean;
			/** False where the provider stopped halfway (a password set but not made to expire). */
			complete: boolean;
		}) => void;
		onClose: () => void;
	}

	let { request, userId, conferenceId, onDone, onClose }: Props = $props();

	let reason = $state('');
	let saving = $state(false);
	const text = $derived(accountActionText(request));
	const destructive = $derived(request.kind === 'suspend' || request.kind === 'removeFactor');

	async function confirm() {
		saving = true;
		try {
			const result = await performAccountAction({ request, userId, conferenceId, reason });
			announceAccountAction(result);
			onDone({
				request,
				temporaryPassword: result.temporaryPassword,
				mailSent: result.mailSent,
				complete: result.complete
			});
		} catch (error) {
			toast.error(errorToastMessage(error));
		} finally {
			saving = false;
		}
	}
</script>

<ActionModal
	title={text.title}
	confirmLabel={text.title}
	confirmClass={destructive ? 'btn-error' : 'btn-primary'}
	confirmDisabled={!reasonIsValid(reason)}
	loading={saving}
	onConfirm={confirm}
	{onClose}
>
	<p>{text.text}</p>
	<p class="text-base-content/70 text-sm">{m.accountChangeMailNotice()}</p>
	<fieldset class="fieldset">
		<legend class="fieldset-legend">{m.accountChangeReason()}</legend>
		<textarea
			bind:value={reason}
			class="textarea w-full"
			required
			minlength="5"
			maxlength="1000"
			placeholder={m.accountChangeReasonPlaceholder()}></textarea>
		<p class="label">{m.accountChangeReasonHint()}</p>
	</fieldset>
</ActionModal>
