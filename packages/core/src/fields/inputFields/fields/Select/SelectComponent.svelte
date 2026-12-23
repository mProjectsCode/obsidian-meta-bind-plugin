<script lang="ts">
	import type { InputFieldSvelteProps } from 'meta-bind-core/src/fields/inputFields/InputFieldSvelteWrapper';
	import type { OptionSourceOption } from 'meta-bind-core/src/fields/inputFields/optionSource/OptionSourceTypes';
	import Button from 'meta-bind-core/src/utils/components/Button.svelte';
	import LiteralRenderComponent from 'meta-bind-core/src/utils/components/LiteralRenderComponent.svelte';
	import type { MBLiteral } from 'meta-bind-core/src/utils/Literal';
	import { stringifyLiteral } from 'meta-bind-core/src/utils/Literal';
	import { getUUID } from 'meta-bind-core/src/utils/Utils';

	const props: InputFieldSvelteProps<MBLiteral> & {
		options: OptionSourceOption[];
	} = $props();

	let value = $state(props.value);
	let options = $state.raw(props.options);
	const groupName = getUUID();

	export function setOptions(newOptions: OptionSourceOption[]): void {
		options = newOptions;
	}

	export function setValue(v: MBLiteral): void {
		value = v;
	}

	function selectOption(option: MBLiteral): void {
		props.onValueChange(option);
	}

	function clear(): void {
		props.onValueChange(null);
	}
</script>

<div role="radiogroup" aria-label="Select an option">
	{#each options as option (option.value)}
		<label
			class={['mb-select-input-element', { 'is-selected': option.value === value }]}
			data-value={stringifyLiteral(option.value)}
		>
			<input
				type="radio"
				name={groupName}
				checked={option.value === value}
				onchange={() => selectOption(option.value)}
			/>
			<LiteralRenderComponent value={option.name}></LiteralRenderComponent>
		</label>
	{/each}
</div>
{#if value !== null}
	<Button onclick={clear}>Clear selection</Button>
{/if}
