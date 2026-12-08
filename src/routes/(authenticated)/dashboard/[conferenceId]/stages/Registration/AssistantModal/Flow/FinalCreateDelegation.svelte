<script lang="ts">
	import ChatBot from '../ChatBot.svelte';
	import Choice from '../Choice.svelte';
	import EndOfChat from '../EndOfChat.svelte';
	import { m } from '#lib/paraglide/messages';
	import { applyHref } from '../../apply/applyPaths';
	interface Props {
		conferenceId: string;
	}

	let { conferenceId }: Props = $props();

	const choices = $derived([
		{
			icon: 'arrow-right',
			title: m.createDelegation(),
			class: 'btn-primary',
			href: applyHref({ conferenceId, path: 'createDelegation' })
		}
	]);
</script>

<ChatBot delay={400}>
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- trusted: translation string authored in messages/ -->
	<p>{@html m.assistantFlowFinalCreateDelegation1()}</p>
	<p>{m.assistantFlowFinalCreateDelegation2()}</p>
</ChatBot>

<ChatBot delay={1400}><p>{m.assistantFlowFinalCreateDelegation3()}</p></ChatBot>
<ChatBot delay={2400}><p>{m.assistantFlowFinalCreateDelegation4()}</p></ChatBot>
<Choice {choices} delay={3400} />
<EndOfChat delay={4000} />
