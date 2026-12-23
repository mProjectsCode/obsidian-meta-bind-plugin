<script lang="ts">
	import type { InputFieldSvelteProps } from 'meta-bind-core/src/fields/inputFields/InputFieldSvelteWrapper';

	const props: InputFieldSvelteProps<boolean> = $props();

	let value = $state(props.value);

	export function setValue(v: boolean): void {
		value = v;
	}

	function toggleValue(): void {
		value = !value;
		props.onValueChange($state.snapshot(value));
	}

	function toggleValueOnKey(event: KeyboardEvent): void {
		if (event.key === ' ') {
			toggleValue();
		}
	}
</script>

<div
	class={['checkbox-container', { 'is-enabled': value }]}
	role="switch"
	tabindex="0"
	aria-checked={value}
	onclick={() => toggleValue()}
	onkeydown={event => toggleValueOnKey(event)}
>
	<input type="checkbox" tabindex="-1" checked={value} />
</div>
