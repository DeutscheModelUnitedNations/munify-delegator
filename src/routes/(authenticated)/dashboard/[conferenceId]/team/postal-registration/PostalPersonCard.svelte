<script lang="ts">
	import { getLocale } from '#lib/paraglide/runtime';
	import { m } from '#lib/paraglide/messages';
	import type {
		AdministrativestatusEnum,
		MediaconsentstatusEnum
	} from '#lib/api/rumbleClient/client';
	import formatNames from '#lib/helpers/formatNames';
	import StatusWidget from '#lib/components/ParticipantStatusWidget.svelte';
	import ParticipantStatusMediaWidget from '#lib/components/ParticipantStatusMediaWidget.svelte';
	import ParticipantAssignedDocumentWidget from '#lib/components/ParticipantAssignedDocumentWidget.svelte';
	import GuardianConsentNotNeeded from '#lib/components/GuardianConsentNotNeeded.svelte';
	import AgreementDetails from '#lib/components/postal/AgreementDetails.svelte';
	import PostalScans from '#lib/components/postal/PostalScans.svelte';
	import LoadBoundary from '#lib/components/LoadBoundary.svelte';
	import type {
		ScannedUserData,
		StatusChange
	} from '#lib/components/scanner/scannedUserFlow.svelte.js';
	import type { PostalStatus } from './postalStatus';

	/** A person scanned at the postal registration: who they are, each document's status, their scans. */
	interface Props {
		conferenceId: string;
		user: NonNullable<ScannedUserData<PostalStatus>['user']>;
		status: PostalStatus | null;
		/** Whether they still need a guardian's consent at the conference */
		guardianNeeded: boolean;
		change: (statusChange: StatusChange) => Promise<void>;
	}

	let { conferenceId, user, status, guardianNeeded, change }: Props = $props();
</script>

<div class="mb-4 flex items-center gap-4">
	<i aria-hidden="true" class="ph-duotone ph-user text-2xl"></i>
	<div class="grow">
		<h3 class="text-xl font-bold">
			{formatNames({
				givenName: user.givenName ?? undefined,
				familyName: user.familyName ?? undefined
			})}
		</h3>
		<p class="text-sm opacity-60">
			{user.birthday ? user.birthday.toLocaleDateString(getLocale()) : ''}
		</p>
		{#if status?.postalSentAt}
			<p class="text-sm">
				<i aria-hidden="true" class="ph-duotone ph-truck"></i>
				{m.postalSentReportedOn({ date: status.postalSentAt.toLocaleDateString(getLocale()) })}
			</p>
		{/if}
	</div>
</div>

<div class="grid grid-cols-1 gap-2 md:gap-4">
	<ParticipantAssignedDocumentWidget
		assignedDocumentNumber={status?.assignedDocumentNumber ?? undefined}
		onSave={async (number?: number) =>
			await change({ assignedDocumentNumber: number, assignNextDocumentNumber: !number })}
	/>
	<StatusWidget
		title={m.userAgreement()}
		icon="ph-signature"
		status={status?.termsAndConditions ?? 'PENDING'}
		changeStatus={async (newStatus: AdministrativestatusEnum) =>
			await change({ termsAndConditions: newStatus })}
	/>
	{#if guardianNeeded}
		<StatusWidget
			title={m.guardianAgreement()}
			icon="ph-shield-star"
			status={status?.guardianConsent ?? 'PENDING'}
			changeStatus={async (newStatus: AdministrativestatusEnum) =>
				await change({ guardianConsent: newStatus })}
		/>
	{:else}
		<GuardianConsentNotNeeded />
	{/if}
	<StatusWidget
		title={m.mediaAgreement()}
		icon="ph-camera"
		status={status?.mediaConsent ?? 'PENDING'}
		changeStatus={async (newStatus: AdministrativestatusEnum) =>
			await change({ mediaConsent: newStatus })}
	/>
	<ParticipantStatusMediaWidget
		title={m.mediaConsentStatus()}
		status={status?.mediaConsentStatus ?? 'NOT_SET'}
		changeStatus={async (newStatus: MediaconsentstatusEnum) =>
			await change({ mediaConsentStatus: newStatus })}
		hotkeys={{ NOT_ALLOWED: 'alt+1', PARTIALLY_ALLOWED: 'alt+2', ALLOWED_ALL: 'alt+3' }}
	/>
</div>

{#if status}
	{@const conferenceParticipantId = status.id}
	<LoadBoundary>
		<section class="mt-6 flex flex-col gap-3">
			<h3 class="text-lg font-bold">{m.userCardDocuments()}</h3>
			<div class="bg-base-200 rounded-box divide-base-300 flex flex-col divide-y px-4 py-1">
				<PostalScans {conferenceId} userId={user.id} {conferenceParticipantId} unfolded />
				<AgreementDetails {conferenceParticipantId} {guardianNeeded} />
			</div>
		</section>
	</LoadBoundary>
{/if}
