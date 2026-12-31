<script lang="ts">
	import { untrack } from 'svelte';
	import { defaults, superForm } from 'sveltekit-superforms';
	import { zod4Client } from 'sveltekit-superforms/adapters';
	import { toast } from 'svelte-sonner';
	import CancelEdit from './CancelEdit.svelte';
	import { client } from '#lib/api/rumbleClient/client';
	import { buildUserFormValues, type UserFormSource } from '#lib/api/userFormValues';
	import Form from '#lib/components/form/Form.svelte';
	import FormDateTimeInput from '#lib/components/form/FormDateTimeInput.svelte';
	import PersonNameFields from '#lib/components/form/PersonNameFields.svelte';
	import { PERSON_NAME_FIELDS } from '#lib/components/form/userFieldOptions';
	import { toCalendarDay } from '#lib/helpers/calendarDay';
	import { m } from '#lib/paraglide/messages';
	import { identityFormSchema } from '#lib/schemata/userForm';
	import { errorToastMessage } from '#lib/utils/toast';

	/**
	 * Participant care corrects a person's name and birthday, which a registered person can no longer
	 * change themselves (`ownIdentityLocked`).
	 */
	interface Props {
		userId: string;
		/** The stored row, which the fields start from */
		user: UserFormSource;
		/** The edit is over, saved or not */
		ondone: () => void;
	}

	let { userId, user, ondone }: Props = $props();

	// Seeded once: following the live row would discard what is being typed
	const initial = untrack(() => {
		const { given_name, family_name, birthday } = buildUserFormValues(user);
		return { given_name, family_name, birthday };
	});
	const form = superForm(defaults(initial, zod4Client(identityFormSchema)), {
		SPA: true,
		validators: zod4Client(identityFormSchema),
		resetForm: false,
		validationMethod: 'oninput',
		async onUpdate({ form: updatedForm }) {
			if (!updatedForm.valid) return;
			const { given_name, family_name, birthday } = updatedForm.data;
			const promise = client.mutate.updateUsersIdentityInfo({
				__args: {
					id: userId,
					givenName: given_name,
					familyName: family_name,
					birthday: toCalendarDay(birthday)
				},
				id: true
			});
			toast.promise(promise, {
				loading: m.genericToastLoading(),
				success: m.saved(),
				error: errorToastMessage
			});
			try {
				await promise;
				ondone();
			} catch {
				// Error already shown by toast.promise
			}
		}
	});
</script>

<Form {form}>
	<PersonNameFields {form} fields={PERSON_NAME_FIELDS} />
	<FormDateTimeInput {form} name="birthday" label={m.birthDate()} enableFutureDates={false} />
</Form>

<CancelEdit onclick={ondone} />
