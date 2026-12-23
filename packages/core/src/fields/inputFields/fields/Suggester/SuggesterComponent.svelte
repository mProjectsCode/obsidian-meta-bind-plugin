<script lang="ts">
	import ClearSelectionButton from 'meta-bind-core/src/fields/inputFields/fields/Select/ClearSelectionButton.svelte';
	import type { InputFieldSvelteProps } from 'meta-bind-core/src/fields/inputFields/InputFieldSvelteWrapper';
	import { MDLinkParser } from 'meta-bind-core/src/parsers/MarkdownLinkParser';
	import Icon from 'meta-bind-core/src/utils/components/Icon.svelte';
	import LinkComponent from 'meta-bind-core/src/utils/components/LinkComponent.svelte';
	import type { MBLiteral } from 'meta-bind-core/src/utils/Literal';

	const props: InputFieldSvelteProps<MBLiteral> & {
		showSuggester: () => void;
	} = $props();

	let value = $state(props.value);
	const pickerLabel = 'Select an option';

	export function setValue(v: MBLiteral): void {
		value = v;
	}

	let str = $derived(value?.toString() ?? 'Unset');
	let mdLink = $derived.by(() => {
		if (MDLinkParser.isLink(str)) {
			try {
				return MDLinkParser.parseLink(str);
			} catch (e) {
				console.warn(e);
			}
		}

		return undefined;
	});
</script>

<div class="mb-suggest-input mb-input-control">
	<div class="mb-suggest-text">
		{#if mdLink !== undefined}
			<LinkComponent mdLink={mdLink}></LinkComponent>
		{:else}
			<span>{str}</span>
		{/if}
	</div>
	<button
		type="button"
		class="clickable-icon"
		aria-label={pickerLabel}
		title={pickerLabel}
		aria-haspopup="dialog"
		onclick={props.showSuggester}
	>
		<Icon mb={props.mb} iconName="list" />
	</button>
	{#if value !== null}
		<ClearSelectionButton mb={props.mb} onclick={() => props.onValueChange(null)} />
	{/if}
</div>
