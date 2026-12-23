<script lang="ts">
	import type { MetaBind } from 'meta-bind-core/src';
	import { ButtonStyleType } from 'meta-bind-core/src/config/ButtonConfig';
	import type { ListEditorOptions } from 'meta-bind-core/src/fields/inputFields/fields/List/ListControlOptions';
	import ListControls from 'meta-bind-core/src/fields/inputFields/fields/List/ListControls.svelte';
	import Button from 'meta-bind-core/src/utils/components/Button.svelte';
	import ModalButtonGroup from 'meta-bind-core/src/utils/components/ModalButtonGroup.svelte';
	import type { MBLiteral } from 'meta-bind-core/src/utils/Literal';
	import { areObjectsEqual } from 'meta-bind-core/src/utils/Utils';

	const { mb, editor, onClose }: { mb: MetaBind; editor: ListEditorOptions; onClose: () => void } = $props();

	let value = $state.raw(editor.value);
	let conflict = $state(false);

	function save(): void {
		if (editor.onSave(value)) {
			onClose();
		} else {
			conflict = true;
		}
	}
</script>

<ListControls
	mb={mb}
	value={value}
	controls={editor.controls}
	onValueChange={(updated: MBLiteral[]) => {
		value = updated;
	}}
/>

{#if conflict}
	<p role="status">The list changed while you were editing. Reopen the editor to get the current items.</p>
{/if}

<ModalButtonGroup>
	<Button onclick={onClose}>Cancel</Button>
	<Button
		variant={ButtonStyleType.PRIMARY}
		disabled={conflict || areObjectsEqual(value, editor.value)}
		onclick={save}
	>
		Save changes
	</Button>
</ModalButtonGroup>
