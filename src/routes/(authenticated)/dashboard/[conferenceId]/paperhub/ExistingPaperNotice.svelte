<script lang="ts">
	import { resolve } from '$app/paths';
	import { client, type PapertypeEnum } from '#lib/api/rumbleClient/client';
	import { m } from '#lib/paraglide/messages';
	import { translatePaperType } from '#lib/utils/enumTranslations';

	/**
	 * Points an author starting a paper at one they already wrote for their delegation, of the same
	 * type on the same agenda item (introduction papers: none), so they keep working on that instead
	 * of writing a second. Only their own papers: delegates do not write a paper together. Only a
	 * hint: a second paper can still be created.
	 */
	interface Props {
		conferenceId: string;
		/** The author: the caller. */
		userId: string;
		delegationId: string;
		type: PapertypeEnum;
		/** The chosen agenda item; empty while none is picked. Ignored for introduction papers. */
		agendaItemId?: string | null;
	}

	let { conferenceId, userId, delegationId, type, agendaItemId }: Props = $props();

	const withoutAgendaItem = $derived(type === 'INTRODUCTION_PAPER');
	const agendaItemKey = $derived(withoutAgendaItem ? null : agendaItemId || undefined);

	const papers = $derived(
		agendaItemKey === undefined
			? []
			: await client.liveQuery.papers({
					__args: {
						where: {
							delegationId: { eq: delegationId },
							author: { id: { eq: userId } },
							type,
							agendaItemId: agendaItemKey === null ? { isNull: true } : { eq: agendaItemKey }
						},
						orderBy: { updatedAt: 'desc' },
						limit: 1
					},
					agendaItem: { title: true, committee: { abbreviation: true } }
				})
	);
	const existing = $derived(papers.at(0));
</script>

{#if existing}
	<div class="alert alert-warning" role="status" data-testid="existing-paper-notice">
		<i aria-hidden="true" class="ph-duotone ph-files text-xl"></i>
		<div class="flex flex-col gap-1">
			<span>
				{existing.agendaItem
					? m.existingPaperNotice({
							type: translatePaperType(type),
							topic: `${existing.agendaItem.committee.abbreviation}: ${existing.agendaItem.title}`
						})
					: m.existingPaperNoticeWithoutTopic({ type: translatePaperType(type) })}
			</span>
			<a
				class="link font-semibold"
				href={resolve(`dashboard/${conferenceId}/paperhub/${existing.id}`)}
			>
				{m.existingPaperOpen()}
			</a>
		</div>
	</div>
{/if}
