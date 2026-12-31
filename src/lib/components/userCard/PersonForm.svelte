<script lang="ts">
	import { untrack } from 'svelte';
	import {
		PERSON_NAME_FIELDS,
		PERSONAL_INFORMATION_FIELDS
	} from '#lib/components/form/userFieldOptions';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import { errorToastMessage } from '#lib/utils/toast';
	import { defaults, superForm } from 'sveltekit-superforms';
	import { zod4Client } from 'sveltekit-superforms/adapters';
	import { adminUserFormSchema } from '#lib/schemata/userForm';
	import Form from '#lib/components/form/Form.svelte';
	import FormTextInput from '#lib/components/form/FormTextInput.svelte';
	import FormTextArea from '#lib/components/form/FormTextArea.svelte';
	import FormSection from '#lib/components/form/FormSection.svelte';
	import { settledIdentityFields } from '#lib/helpers/identityLock';
	import AddressSection from '#lib/components/form/AddressSection.svelte';
	import PersonNameFields from '#lib/components/form/PersonNameFields.svelte';
	import PersonalInformationFields from '#lib/components/form/PersonalInformationFields.svelte';
	import {
		buildUserFormValues,
		toUpdateUserArgs,
		type UserFormSource
	} from '#lib/api/userFormValues';
	import { ADDRESS_FIELDS, addressRules } from '#lib/helpers/addressRules';
	import { toast } from 'svelte-sonner';
	import CancelEdit from './CancelEdit.svelte';

	/** Edits a person's details. The email address comes from the sign-in account and is not one. */
	interface Props {
		userId: string;
		/** The stored row, which the fields start from */
		user: UserFormSource;
		/** The reader's own profile with name and birthday locked (`ownIdentityLocked`) */
		identityLocked: boolean;
		/** The edit is over, saved or not */
		ondone: () => void;
	}

	let { userId, user, identityLocked, ondone }: Props = $props();

	const lockedFields = $derived(identityLocked ? settledIdentityFields(user) : []);

	// Seeded once: following the live row would discard what is being typed
	const form = superForm(
		defaults(
			untrack(() => buildUserFormValues(user)),
			zod4Client(adminUserFormSchema)
		),
		{
			SPA: true,
			validators: zod4Client(adminUserFormSchema),
			resetForm: false,
			validationMethod: 'oninput',
			async onUpdate({ form: updatedForm }) {
				if (!updatedForm.valid) return;

				const promise = client.mutate.updateUser({
					__args: toUpdateUserArgs({ id: userId, values: updatedForm.data }),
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
		}
	);

	const { form: formData } = form;
	// which of postal code, city and region the picked country's addresses use
	const address = $derived(addressRules($formData.country));
</script>

<!-- Laid out like the profile page (`/my-account`): flat sections with an icon each, no boxes in the box -->
<Form {form} requireTaintedToSubmit={true}>
	<FormSection title={m.contactInformation()} icon="address-book">
		<div class="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
			<PersonNameFields {form} fields={PERSON_NAME_FIELDS} locked={lockedFields} />
		</div>
		<FormTextInput {form} name="phone" label={m.phoneNumber()} placeholder="+49 123456789" />
		<FormTextArea
			{form}
			name="emergencyContacts"
			label={m.emergencyContacts()}
			placeholder={m.emergencyContactsPlaceholder()}
		/>
	</FormSection>
	<AddressSection {form} fields={ADDRESS_FIELDS} rules={address} />
	<FormSection title={m.personalInformation()} icon="user">
		<div class="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
			<PersonalInformationFields
				{form}
				fields={PERSONAL_INFORMATION_FIELDS}
				birthdayLocked={lockedFields.includes('birthday')}
			/>
		</div>
	</FormSection>
</Form>

<CancelEdit onclick={ondone} />
