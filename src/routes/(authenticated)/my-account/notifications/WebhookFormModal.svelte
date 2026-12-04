<!--
	@component
	Saves a new webhook of the caller, or changes one: its name, kind (only when new), address and
	token. A change leaves the token empty to keep the stored one; it is never shown again.
	Always open: render it inside an `{#if}` and close it in `onclose`.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import { defaults } from 'sveltekit-superforms';
	import { zod4Client } from 'sveltekit-superforms/adapters';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import Modal from '#lib/components/Modal.svelte';
	import Form from '#lib/components/form/Form.svelte';
	import FormSelect from '#lib/components/form/FormSelect.svelte';
	import FormTextInput from '#lib/components/form/FormTextInput.svelte';
	import { mutationForm } from '#lib/components/form/mutationForm';
	import {
		webhookChangeOf,
		webhookFormSchema,
		type WebhookKind
	} from '#lib/schemata/notificationWebhook';

	interface Props {
		/** The webhook to change; none for a new one. */
		webhook?: { id: string; name: string; kind: WebhookKind; url: string };
		onclose: () => void;
	}

	let { webhook, onclose }: Props = $props();
	let open = $state(true);

	const existing = untrack(() => webhook);
	const schema = webhookFormSchema({ tokenRequired: !existing });
	const form = mutationForm({
		initial: defaults(
			{
				name: existing?.name ?? '',
				kind: existing?.kind ?? 'CLAUDE_ROUTINE',
				url: existing?.url ?? '',
				token: ''
			},
			zod4Client(schema)
		),
		validators: zod4Client(schema),
		save: async (data) => {
			await (existing
				? client.mutate.updateNotificationWebhook({
						__args: { id: existing.id, ...webhookChangeOf({ stored: existing, entered: data }) }
					})
				: client.mutate.createNotificationWebhook({ __args: data }));
			onclose();
		}
	});
	const { form: values } = form;

	const kindOptions = [
		{ value: 'CLAUDE_ROUTINE', label: m.webhookKindClaudeRoutine() },
		{ value: 'GENERIC', label: m.webhookKindGeneric() }
	];
	const routine = $derived($values.kind === 'CLAUDE_ROUTINE');
</script>

<Modal bind:open title={existing ? m.webhookEdit() : m.webhookAdd()} keepOpenOnBackdrop {onclose}>
	<Form {form} requireTaintedToSubmit={!!existing}>
		<FormTextInput {form} name="name" label={m.webhookName()} placeholder={m.webhookNameHint()} />
		{#if existing}
			<p class="text-sm">
				<span class="text-base-content/70">{m.webhookKind()}:</span>
				{routine ? m.webhookKindClaudeRoutine() : m.webhookKindGeneric()}
			</p>
		{:else}
			<FormSelect {form} name="kind" label={m.webhookKind()} options={kindOptions} />
		{/if}
		<FormTextInput
			{form}
			name="url"
			label={m.webhookUrl()}
			description={routine ? m.webhookUrlRoutineHint() : m.webhookUrlGenericHint()}
			placeholder={routine
				? 'https://api.anthropic.com/v1/claude_code/routines/trig_…/fire'
				: 'https://'}
		/>
		<FormTextInput
			{form}
			name="token"
			type="password"
			label={m.webhookToken()}
			description={existing
				? m.webhookTokenKeepHint()
				: routine
					? m.webhookTokenRoutineHint()
					: m.webhookTokenGenericHint()}
			placeholder={routine ? 'sk-ant-oat01-…' : ''}
		/>
	</Form>
</Modal>
