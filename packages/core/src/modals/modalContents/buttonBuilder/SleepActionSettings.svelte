<script lang="ts">
	import type { SleepButtonAction } from 'meta-bind-core/src/config/ButtonConfig';
	import SettingComponent from 'meta-bind-core/src/utils/components/SettingComponent.svelte';

	const {
		action = $bindable(),
	}: {
		action: SleepButtonAction;
	} = $props();
</script>

<SettingComponent name="Sleep time" description="The time to sleep in milliseconds.">
	<input type="number" bind:value={action.ms} placeholder="100 ms" />
</SettingComponent>
