<script lang="ts">
	import { untrack } from 'svelte';
	import ConferenceSettingsEditor from './ConferenceSettingsEditor.svelte';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();
	const conferenceId = untrack(() => params.conferenceId);
</script>

<!-- The editor seeds its form once, so a different conference gets a fresh one. -->
{#key conferenceId}
	<ConferenceSettingsEditor {conferenceId} />
{/key}
