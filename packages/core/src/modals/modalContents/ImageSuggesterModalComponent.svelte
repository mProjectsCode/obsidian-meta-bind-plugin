<script lang="ts">
	import type { SuggesterOption } from 'meta-bind-core/src/fields/inputFields/fields/Suggester/SuggesterHelper';
	import ImageSuggesterCard from 'meta-bind-core/src/modals/modalContents/ImageSuggesterModalCard.svelte';
	import type { MetaBind } from '../..';
	import { ButtonStyleType } from '../../config/ButtonConfig';
	import Button from '../../utils/components/Button.svelte';
	import ModalButtonGroup from '../../utils/components/ModalButtonGroup.svelte';

	const {
		mb,
		options,
		canSelectNone,
		onSelect,
		onCancel,
	}: {
		mb: MetaBind;
		options: SuggesterOption<string>[];
		canSelectNone: boolean;
		onSelect: (item: string | undefined) => void;
		onCancel: () => void;
	} = $props();

	let search = $state('');
	let fuzzySearch = mb.internal.createFuzzySearch();

	let filteredOptions: SuggesterOption<string>[] = $derived.by(() => {
		if (!search) {
			return options;
		}

		fuzzySearch.setSearch(search);

		return fuzzySearch.filterItems(options, x => x.value);
	});
</script>

<div class="mb-image-modal-header">
	<input type="text" bind:value={search} placeholder="Search images..." />
</div>
<div class="mb-image-card-grid">
	{#each filteredOptions as option, loopIndex (loopIndex)}
		<ImageSuggesterCard mb={mb} image={option.value} onSelect={onSelect}></ImageSuggesterCard>
	{/each}
</div>

<ModalButtonGroup>
	{#if canSelectNone}
		<Button variant={ButtonStyleType.PRIMARY} onclick={() => onSelect(undefined)}>Select none</Button>
	{/if}
	<Button onclick={() => onCancel()}>Cancel</Button>
</ModalButtonGroup>
