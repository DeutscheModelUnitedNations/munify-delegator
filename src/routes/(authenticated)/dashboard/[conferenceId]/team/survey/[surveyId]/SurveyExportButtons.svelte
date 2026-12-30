<script lang="ts">
	import { fetchAllRows } from '#lib/api/allRows';
	import { client } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import { downloadCSV } from '#lib/utils/downloadHelpers';
	import { getFullTranslatedCountryNameFromISO3Code } from '#lib/utils/nationTranslationHelper.svelte.js';
	import {
		buildUserRoleMap,
		buildUserRow,
		byFamilyName,
		collectNotAnswered,
		roleInfoOf,
		type ExportDelegationMember,
		type ExportSingleParticipant,
		type ExportUser,
		type RoleInfo
	} from './surveyExport';

	interface Props {
		surveyId: string;
		conferenceId: string;
	}

	let { surveyId, conferenceId }: Props = $props();

	// The file names and one button per option; the rows themselves are fetched on click.
	const survey = $derived(
		await client.liveQuery.surveyQuestion({
			__args: { id: surveyId },
			id: true,
			title: true,
			options: { id: true, title: true, countSurveyAnswers: true }
		})
	);
	const surveyTitle = $derived(survey.title);
	const options = $derived(survey.options);
	const totalAnswers = $derived(options.reduce((sum, o) => sum + o.countSurveyAnswers, 0));

	type SurveyOption = (typeof options)[number];

	let loadingStates = $state<Record<string, boolean>>({});
	let exportDataCache: ExportData | null = null;

	interface ExportData {
		surveyAnswers: { id: string; option: { id: string }; user: ExportUser }[];
		delegationMembers: ExportDelegationMember[];
		singleParticipants: ExportSingleParticipant[];
		userRoleMap: Map<string, RoleInfo>;
	}

	const exportUser = {
		id: true,
		givenName: true,
		familyName: true,
		email: true,
		pronouns: true,
		birthday: true
	} as const;

	const setLoading = ({ key, value }: { key: string; value: boolean }) => {
		loadingStates = { ...loadingStates, [key]: value };
	};

	// Fetch and cache export data
	const fetchExportData = async (): Promise<ExportData> => {
		if (exportDataCache) return exportDataCache;

		const [surveyAnswers, delegationMembers, singleParticipants] = await Promise.all([
			fetchAllRows((page) =>
				client.query.surveyAnswers({
					__args: { where: { questionId: { eq: surveyId } }, orderBy: { id: 'asc' }, ...page },
					option: { id: true },
					user: exportUser
				})
			),
			fetchAllRows((page) =>
				client.query.delegationMembers({
					__args: {
						where: {
							conference: { id: { eq: conferenceId } },
							delegation: { assignedRoleId: { isNotNull: true } }
						},
						orderBy: { id: 'asc' },
						...page
					},
					user: exportUser,
					delegation: {
						assignedRole: { kind: true, name: true, nation: { alpha3Code: true } }
					},
					assignedCommittee: { name: true }
				})
			),
			fetchAllRows((page) =>
				client.query.singleParticipants({
					__args: {
						where: {
							conference: { id: { eq: conferenceId } },
							assignedRoleId: { isNotNull: true }
						},
						orderBy: { id: 'asc' },
						...page
					},
					user: exportUser,
					assignedRole: { name: true }
				})
			)
		]);

		exportDataCache = {
			surveyAnswers,
			delegationMembers,
			singleParticipants,
			userRoleMap: buildUserRoleMap({
				delegationMembers,
				singleParticipants,
				nationName: getFullTranslatedCountryNameFromISO3Code
			})
		};

		return exportDataCache;
	};

	// CSV headers for user data
	const getUserHeaders = (): string[] => [
		m.userId(),
		m.familyName(),
		m.givenName(),
		m.email(),
		m.pronouns(),
		m.birthDate(),
		m.roleType(),
		m.role(),
		m.committee()
	];

	const downloadAllResults = async () => {
		const key = 'all';
		setLoading({ key, value: true });
		try {
			const exportData = await fetchExportData();
			const header = [...getUserHeaders(), m.surveyOption()];
			const data = exportData.surveyAnswers
				.map((answer) => {
					const option = options.find((o) => o.id === answer.option.id);
					return buildUserRow({
						user: answer.user,
						roleInfo: roleInfoOf({ userRoleMap: exportData.userRoleMap, userId: answer.user.id }),
						additionalColumns: [option?.title ?? '']
					});
				})
				.sort(byFamilyName);

			downloadCSV({ header, data, filename: `${surveyTitle}_results.csv` });
		} finally {
			setLoading({ key, value: false });
		}
	};

	const downloadNotAnswered = async () => {
		const key = 'not-answered';
		setLoading({ key, value: true });
		try {
			const exportData = await fetchExportData();

			const answeredUserIds = new Set(exportData.surveyAnswers.map((a) => a.user.id));
			const notAnsweredUsers = collectNotAnswered({
				answeredUserIds,
				participants: [...exportData.delegationMembers, ...exportData.singleParticipants],
				userRoleMap: exportData.userRoleMap
			});

			const header = getUserHeaders();
			const data = notAnsweredUsers
				.map(({ user, roleInfo }) => buildUserRow({ user, roleInfo }))
				.sort(byFamilyName);

			downloadCSV({ header, data, filename: `${surveyTitle}_not_answered.csv` });
		} finally {
			setLoading({ key, value: false });
		}
	};

	const downloadByOption = async (option: SurveyOption) => {
		const key = `option-${option.id}`;
		setLoading({ key, value: true });
		try {
			const exportData = await fetchExportData();
			const header = getUserHeaders();
			const data = exportData.surveyAnswers
				.filter((answer) => answer.option.id === option.id)
				.map((answer) =>
					buildUserRow({
						user: answer.user,
						roleInfo: roleInfoOf({ userRoleMap: exportData.userRoleMap, userId: answer.user.id })
					})
				)
				.sort(byFamilyName);

			downloadCSV({ header, data, filename: `${surveyTitle}_${option.title}.csv` });
		} finally {
			setLoading({ key, value: false });
		}
	};
</script>

{#snippet exportTile(
	title: string,
	key: string,
	icon: string,
	onclick: () => void,
	count?: number,
	accent = false
)}
	<button
		class="group relative flex cursor-pointer items-center gap-3 rounded-box border p-3 text-left transition hover:-translate-y-0.5 hover:border-primary hover:shadow-md disabled:cursor-progress disabled:opacity-60 {accent
			? 'border-primary/40 bg-primary/10'
			: 'border-base-300 bg-base-100/60'}"
		disabled={loadingStates[key] ?? false}
		{onclick}
	>
		<span
			class="flex size-11 flex-none items-center justify-center rounded-field text-xl {accent
				? 'bg-primary text-primary-content'
				: 'bg-base-300 text-base-content/80 group-hover:bg-primary/20 group-hover:text-primary'}"
		>
			{#if loadingStates[key]}
				<span class="loading loading-md loading-spinner"></span>
			{:else}
				<i aria-hidden="true" class="ph-duotone {icon}"></i>
			{/if}
		</span>
		<span class="flex min-w-0 flex-1 flex-col">
			<span class="truncate font-semibold">{title}</span>
			<span class="flex items-center gap-2 text-xs text-base-content/50">
				<span class="font-mono">CSV</span>
				{#if count !== undefined}
					<span class="flex items-center gap-1">
						<i aria-hidden="true" class="ph-duotone ph-user"></i>
						{count}
					</span>
				{/if}
			</span>
		</span>
		<i
			aria-hidden="true"
			class="ph-duotone ph-download-simple text-sm text-base-content/30 transition group-hover:text-primary"
		></i>
	</button>
{/snippet}

<div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
	{@render exportTile(
		m.exportAllResults(),
		'all',
		'ph-list-dashes',
		downloadAllResults,
		totalAnswers,
		true
	)}
	{@render exportTile(m.exportNotAnswered(), 'not-answered', 'ph-clock-user', downloadNotAnswered)}
	{#each options as option (option.id)}
		{@render exportTile(
			option.title,
			`option-${option.id}`,
			'ph-list-checks',
			() => downloadByOption(option),
			option.countSurveyAnswers
		)}
	{/each}
</div>
