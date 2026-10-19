<script lang="ts">
	import type { InputButtonAction } from 'meta-bind-core/src/config/ButtonConfig';
	import SettingComponent from 'meta-bind-core/src/utils/components/SettingComponent.svelte';

	const {
		action = $bindable(),
	}: {
		action: InputButtonAction;
	} = $props();
</script>

<SettingComponent name="Text" description="The text to input at the cursor.">
	<input type="text" bind:value={action.str} placeholder="some text" />
</SettingComponent>
