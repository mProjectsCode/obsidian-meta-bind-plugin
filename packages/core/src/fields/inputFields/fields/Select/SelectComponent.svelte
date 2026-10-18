<script lang="ts">
	import type { OptionInputFieldArgument } from 'meta-bind-core/src/fields/fieldArguments/inputFieldArguments/arguments/OptionInputFieldArgument';
	import type { InputFieldSvelteProps } from 'meta-bind-core/src/fields/inputFields/InputFieldSvelteWrapper';
	import LiteralRenderComponent from 'meta-bind-core/src/utils/components/LiteralRenderComponent.svelte';
	import type { MBLiteral } from 'meta-bind-core/src/utils/Literal';
	import { stringifyLiteral } from 'meta-bind-core/src/utils/Literal';

	const props: InputFieldSvelteProps<MBLiteral> & {
		options: OptionInputFieldArgument[];
	} = $props();

	let value = $state(props.value);

	export function setValue(v: MBLiteral): void {
		value = v;
	}

	function selectOption(option: MBLiteral): void {
		if (value === option) {
			value = null;
		} else {
			value = option;
		}
		props.onValueChange($state.snapshot(value));
	}

	function selectOptionOnKey(event: KeyboardEvent, option: MBLiteral): void {
		if (event.key === ' ') {
			selectOption(option);
		}
	}
</script>

{#each props.options as option, loopIndex (loopIndex)}
	<div
		class="mb-select-input-element"
		class:is-selected={option.value === value}
		role="button"
		tabindex="0"
		onclick={e => {
			if (e.target instanceof HTMLInputElement) {
				return;
			}
			selectOption(option.value);
		}}
		onkeypress={event => selectOptionOnKey(event, option.value)}
		data-value={stringifyLiteral(option.value)}
	>
		<input type="checkbox" checked={option.value === value} oninput={() => selectOption(option.value)} />
		<LiteralRenderComponent value={option.name}></LiteralRenderComponent>
	</div>
{/each}
