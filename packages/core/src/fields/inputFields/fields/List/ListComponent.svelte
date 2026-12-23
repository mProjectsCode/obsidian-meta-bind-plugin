<script lang="ts">
	import type { ListControlOptions } from 'meta-bind-core/src/fields/inputFields/fields/List/ListControlOptions';
	import ListControls from 'meta-bind-core/src/fields/inputFields/fields/List/ListControls.svelte';
	import type { InputFieldSvelteProps } from 'meta-bind-core/src/fields/inputFields/InputFieldSvelteWrapper';
	import type { MBLiteral } from 'meta-bind-core/src/utils/Literal';

	const props: InputFieldSvelteProps<MBLiteral[]> & {
		controls: ListControlOptions;
		onEditList?: () => void;
	} = $props();

	let value = $state.raw(props.value);

	export function setValue(newValue: MBLiteral[]): void {
		value = newValue;
	}
</script>

<ListControls
	mb={props.mb}
	value={value}
	controls={props.controls}
	onValueChange={props.onValueChange}
	onEditList={props.onEditList}
/>
