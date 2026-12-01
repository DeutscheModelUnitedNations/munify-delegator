<script lang="ts">
	import { client } from '#lib/api/rumbleClient/client';
	import { getCurrentUser } from '#lib/state/currentUser.svelte.js';
	import { toast } from 'svelte-sonner';
	import { m } from '#lib/paraglide/messages';
	import { errorToastMessage } from '#lib/utils/toast';
	import { resolve } from '$app/paths';

	// The signed-in person does not change while the page is open.
	const currentUser = await getCurrentUser();

	const dbUser = await client.query.user({
		__args: { id: currentUser.sub },
		wantsJoinTeamInformation: true
	});

	let signedUp = $state(dbUser?.wantsJoinTeamInformation ?? false);
	let loading = $state(false);

	const toggleSignUp = async (value: boolean) => {
		loading = true;
		const promise = Promise.resolve(
			client.mutate.updateUsersNewsletterPreferences({
				__args: { email: currentUser.email, wantsJoinTeamInformation: value }
			})
		);
		toast.promise(promise, {
			success: value ? m.teamTenderSignUpSuccess() : m.teamTenderUnsubscribeSuccess(),
			error: errorToastMessage,
			loading: m.teamTenderLoading()
		});
		try {
			await promise;
			signedUp = value;
		} finally {
			loading = false;
		}
	};
</script>

<div
	class="bg-base-200 rounded-box flex min-h-[80vh] w-full flex-col items-center justify-center p-5 text-center sm:p-10"
>
	<div class="card bg-base-100 max-w-lg">
		<div class="card-body items-center">
			<i aria-hidden="true" class="ph-duotone ph-megaphone text-primary mb-4 text-5xl"></i>
			<h1 class="text-3xl font-bold">{m.teamTenderTitle()}</h1>

			{#if signedUp}
				<div class="alert alert-success mt-6">
					<i aria-hidden="true" class="ph-duotone ph-check-circle text-xl"></i>
					<div>
						<h3 class="font-bold">{m.teamTenderAlreadySignedUp()}</h3>
						<p class="text-sm">{m.teamTenderAlreadySignedUpDescription()}</p>
					</div>
				</div>
				<button
					class="btn btn-outline btn-error mt-4"
					disabled={loading}
					onclick={() => toggleSignUp(false)}
				>
					{m.teamTenderUnsubscribe()}
				</button>
			{:else}
				<p class="mt-4 max-w-md text-base">{m.teamTenderDescription()}</p>
				<button class="btn btn-primary mt-6" disabled={loading} onclick={() => toggleSignUp(true)}>
					<i aria-hidden="true" class="ph-duotone ph-paper-plane-tilt"></i>
					{m.teamTenderSignUp()}
				</button>
			{/if}

			<div class="divider"></div>

			<a class="link link-hover text-sm" href={resolve('my-account')}
				>{m.teamTenderManagePreferences()}</a
			>
		</div>
	</div>
</div>
