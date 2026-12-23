<script lang="ts">
	import type { InputFieldSvelteProps } from 'meta-bind-core/src/fields/inputFields/InputFieldSvelteWrapper';

	const props: InputFieldSvelteProps<string> = $props();

	let value = $state(props.value);

	export function setValue(v: string): void {
		value = v;
	}
</script>

<input
	class="mb-input-control"
	type="datetime-local"
	bind:value={value}
	oninput={() => props.onValueChange($state.snapshot(value))}
/>
