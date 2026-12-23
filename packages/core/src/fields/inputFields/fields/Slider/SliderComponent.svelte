<script lang="ts">
	import type { InputFieldSvelteProps } from 'meta-bind-core/src/fields/inputFields/InputFieldSvelteWrapper';

	const props: InputFieldSvelteProps<number> & {
		minValue: number;
		maxValue: number;
		stepSize: number;
		addLabels: boolean;
	} = $props();

	let value = $state(props.value);

	const fillRatio = $derived.by(() => {
		const range = props.maxValue - props.minValue;
		if (range <= 0) {
			return 0;
		}
		return Math.min(1, Math.max(0, (value - props.minValue) / range));
	});

	export function setValue(v: number): void {
		value = v;
	}
</script>

{#if props.addLabels}
	<span class="mb-slider-input-label">{props.minValue}</span>
{/if}
<input
	class="mb-slider-input slider"
	type="range"
	tabindex="0"
	style:--slider-fill-ratio={fillRatio}
	aria-label={value.toString()}
	min={props.minValue}
	max={props.maxValue}
	step={props.stepSize}
	bind:value={value}
	oninput={() => props.onValueChange($state.snapshot(value))}
/>
{#if props.addLabels}
	<span class="mb-slider-input-label">{props.maxValue}</span>
{/if}
