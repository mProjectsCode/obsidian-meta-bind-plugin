<script lang="ts">
	import { ButtonStyleType } from 'meta-bind-core/src/config/ButtonConfig';
	import Button from 'meta-bind-core/src/utils/components/Button.svelte';
	import ModalButtonGroup from 'meta-bind-core/src/utils/components/ModalButtonGroup.svelte';

	const {
		message,
		confirmText,
		onConfirm,
		onCancel,
	}: {
		message: string;
		confirmText: string;
		onConfirm: () => void;
		onCancel: () => void;
	} = $props();
</script>

<p>{message}</p>

<ModalButtonGroup>
	<Button onclick={onCancel}>Cancel</Button>
	<Button variant={ButtonStyleType.DESTRUCTIVE} onclick={onConfirm}>{confirmText}</Button>
</ModalButtonGroup>
