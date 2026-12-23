<script lang="ts">
	import type { MetaBind } from 'meta-bind-core/src';
	import Icon from 'meta-bind-core/src/utils/components/Icon.svelte';

	const { mb, onclick }: { mb: MetaBind; onclick: () => void } = $props();
	const label = 'Clear selection';
</script>

<button type="button" class="clickable-icon mb-choice-clear" title={label} aria-label={label} onclick={onclick}>
	<Icon mb={mb} iconName="x" />
</button>
