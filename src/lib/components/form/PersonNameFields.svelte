<script lang="ts" generics="A extends Record<string, unknown>, B, N extends FormPath<A> & keyof A">
	import type { FormPath, SuperForm } from 'sveltekit-superforms';
	import type { IdentityField } from '#lib/helpers/identityLock';
	import { m } from '#lib/paraglide/messages';
	import FormTextInput from './FormTextInput.svelte';
	import type { PERSON_NAME_FIELDS } from './userFieldOptions';

	/** The fields of a person's legal name in a form, for the caller to lay out (`PERSON_NAME_FIELDS`). */
	interface Props {
		form: SuperForm<A, B>;
		fields: Record<keyof typeof PERSON_NAME_FIELDS, N>;
		/** What of name and birthday the reader may no longer change (`settledIdentityFields`), said below. */
		locked?: readonly IdentityField[];
	}

	let { form, fields, locked = [] }: Props = $props();
</script>

<FormTextInput
	{form}
	name={fields.givenName}
	label={m.firstName()}
	placeholder={m.firstName()}
	disabled={locked.includes('givenName')}
/>
<FormTextInput
	{form}
	name={fields.familyName}
	label={m.lastName()}
	placeholder={m.lastName()}
	disabled={locked.includes('familyName')}
/>
{#if locked.length > 0}
	<!-- Why a registered person finds their name and birthday locked (`ownIdentityLocked`) -->
	<div class="alert alert-soft text-base-content text-sm sm:col-span-full">
		<i aria-hidden="true" class="ph-duotone ph-lock-key text-lg"></i>
		<p>{m.identityLocked()}</p>
	</div>
{/if}
