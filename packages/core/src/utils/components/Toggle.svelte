<script lang="ts">
	let {
		checked = $bindable(),
		label,
	}: {
		checked?: boolean;
		label?: string;
	} = $props();

	let boolChecked = $derived(checked ?? false);
</script>

<div
	class={['checkbox-container', { 'is-enabled': boolChecked }]}
	role="switch"
	tabindex="0"
	aria-checked={boolChecked}
	aria-label={label}
	onclick={() => (checked = !boolChecked)}
	onkeydown={e => {
		if (e.key === ' ') {
			checked = !boolChecked;
		}
	}}
>
	<input type="checkbox" tabindex="-1" checked={boolChecked} />
</div>
