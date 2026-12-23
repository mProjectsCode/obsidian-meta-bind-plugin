<script lang="ts">
	import ClearSelectionButton from 'meta-bind-core/src/fields/inputFields/fields/Select/ClearSelectionButton.svelte';
	import type { InputFieldSvelteProps } from 'meta-bind-core/src/fields/inputFields/InputFieldSvelteWrapper';
	import type { OptionSourceOption } from 'meta-bind-core/src/fields/inputFields/optionSource/OptionSourceTypes';
	import type { MBLiteral } from 'meta-bind-core/src/utils/Literal';

	const props: InputFieldSvelteProps<MBLiteral> & {
		options: OptionSourceOption[];
	} = $props();

	let value = $state(props.value);
	let options = $state.raw(props.options);
	const selected = $derived(options.findIndex(option => option.value === value));

	export function setOptions(newOptions: OptionSourceOption[]): void {
		options = newOptions;
	}

	export function setValue(v: MBLiteral): void {
		value = v;
	}

	function clear(): void {
		props.onValueChange(null);
	}
</script>

<span class="mb-choice-trigger">
	<select
		class="dropdown mb-input-control"
		aria-label="Select an option"
		value={selected.toString()}
		onchange={event => {
			const option = options[Number(event.currentTarget.value)];
			if (option) {
				props.onValueChange(option.value);
			}
		}}
	>
		{#if selected === -1}
			<option value="-1" disabled>{value ?? 'Select an option'}</option>
		{/if}
		{#each options as option, loopIndex (loopIndex)}
			<option value={loopIndex.toString()}>{option.name}</option>
		{/each}
	</select>
	{#if value !== null}
		<ClearSelectionButton mb={props.mb} onclick={clear} />
	{/if}
</span>
