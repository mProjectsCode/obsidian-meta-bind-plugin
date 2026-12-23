<script lang="ts">
	import type { InputFieldSvelteProps } from 'meta-bind-core/src/fields/inputFields/InputFieldSvelteWrapper';
	import type { OptionSourceOption } from 'meta-bind-core/src/fields/inputFields/optionSource/OptionSourceTypes';
	import Button from 'meta-bind-core/src/utils/components/Button.svelte';
	import LiteralRenderComponent from 'meta-bind-core/src/utils/components/LiteralRenderComponent.svelte';
	import type { MBLiteral } from 'meta-bind-core/src/utils/Literal';
	import { stringifyLiteral } from 'meta-bind-core/src/utils/Literal';

	const props: InputFieldSvelteProps<MBLiteral[]> & {
		options: OptionSourceOption[];
	} = $props();

	let value = $state(props.value);
	let options = $state.raw(props.options);

	export function setOptions(newOptions: OptionSourceOption[]): void {
		options = newOptions;
	}

	export function setValue(v: MBLiteral[]): void {
		value = v;
	}

	function selectOption(option: MBLiteral, checked: boolean): void {
		props.onValueChange(checked ? [...value, option] : value.filter(item => item !== option));
	}

	function clear(): void {
		props.onValueChange([]);
	}
</script>

<div role="group" aria-label="Select options">
	{#each options as option (option.value)}
		<label
			class={['mb-select-input-element mb-mod-multi', { 'is-selected': value.includes(option.value) }]}
			data-value={stringifyLiteral(option.value)}
		>
			<input
				type="checkbox"
				checked={value.includes(option.value)}
				onchange={event => selectOption(option.value, event.currentTarget.checked)}
			/>
			<LiteralRenderComponent value={option.name}></LiteralRenderComponent>
		</label>
	{/each}
</div>
{#if value.length > 0}
	<Button onclick={clear}>Clear selection</Button>
{/if}
