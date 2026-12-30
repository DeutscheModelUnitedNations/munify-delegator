<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { fetchAllRows } from '#lib/api/allRows';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import GenericDownloadButton from './GenericDownloadButton.svelte';
	import { downloadSemicolonCsv, fetchConferenceTitle, fileNamePrefix } from './seatDownloads';

	let { conferenceId }: { conferenceId: string } = $props();

	const downloadSupervisorData = async () => {
		const [supervisors, title] = await Promise.all([
			fetchAllRows((page) =>
				client.query.conferenceSupervisors({
					__args: {
						where: { conference: { id: { eq: conferenceId } } },
						orderBy: { id: 'asc' },
						...page
					},
					id: true,
					user: { id: true, givenName: true, familyName: true, email: true }
				})
			),
			fetchConferenceTitle(conferenceId)
		]);

		if (supervisors.length === 0) {
			toast.error(m.noDataFound());
			return;
		}

		downloadSemicolonCsv({
			rows: [
				[m.firstName(), m.lastName(), m.email()],
				...[...supervisors]
					.sort((a, b) => (a.user.familyName ?? '').localeCompare(b.user.familyName ?? ''))
					.map((supervisor) => [
						supervisor.user.givenName ?? '',
						supervisor.user.familyName ?? '',
						supervisor.user.email
					])
			],
			filename: `${fileNamePrefix(title)}_supervisors.csv`
		});
	};
</script>

<GenericDownloadButton tip={m.supervisors()} getData={downloadSupervisorData} />
