<script lang="ts">
	import type { MetaBind } from 'meta-bind-core/src';
	import { ButtonStyleType } from 'meta-bind-core/src/config/ButtonConfig';
	import type { OptionSourceOption } from 'meta-bind-core/src/fields/inputFields/optionSource/OptionSourceTypes';
	import { deduplicateOptions } from 'meta-bind-core/src/fields/inputFields/optionSource/OptionSourceUtils';
	import type { ChoicePickerOptions } from 'meta-bind-core/src/modals/modalContents/ChoicePickerOptions';
	import Button from 'meta-bind-core/src/utils/components/Button.svelte';
	import Icon from 'meta-bind-core/src/utils/components/Icon.svelte';
	import ModalButtonGroup from 'meta-bind-core/src/utils/components/ModalButtonGroup.svelte';
	import type { MBLiteral } from 'meta-bind-core/src/utils/Literal';
	import { stringifyLiteral } from 'meta-bind-core/src/utils/Literal';
	import { onMount } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';

	const { mb, picker, onClose }: { mb: MetaBind; picker: ChoicePickerOptions; onClose: () => void } = $props();

	const initial = new Set(picker.multiple ? picker.value : [picker.value]);
	const selected = new SvelteSet(initial);
	const fuzzySearch = mb.internal.createFuzzySearch();
	let search = $state('');
	let input: HTMLInputElement;
	let results: HTMLDivElement;

	onMount(() => input.focus());

	const options = $derived.by(() => {
		const current = picker.multiple ? [...initial, ...selected] : [];
		return deduplicateOptions<OptionSourceOption>([
			...picker.options,
			...current.map(value => ({ value, name: stringifyLiteral(value) || 'Empty' })),
		]);
	});
	const filtered = $derived.by(() => {
		const query = search.trim();
		if (!query) {
			return options;
		}
		fuzzySearch.setSearch(query);
		return fuzzySearch.filterItems(options, option => [option.name, option.description].filter(Boolean).join(' '));
	});
	const custom = $derived(search.trim());
	const canAdd = $derived(picker.allowOther && custom !== '' && !options.some(option => option.value === custom));
	const changeCount = $derived.by(() => {
		if (!picker.multiple) {
			return 0;
		}
		const added = [...selected].filter(value => !initial.has(value)).length;
		const removed = [...initial].filter(value => !selected.has(value)).length;
		return added + removed;
	});

	function choose(value: MBLiteral): void {
		if (!picker.multiple) {
			picker.onSelect(value);
			onClose();
		} else if (selected.has(value)) {
			selected.delete(value);
		} else {
			selected.add(value);
		}
	}

	function apply(): void {
		if (picker.multiple) {
			picker.onApply(
				[...selected].filter(value => !initial.has(value)),
				[...initial].filter(value => !selected.has(value)),
			);
		}
		onClose();
	}

	function onSearchKey(event: KeyboardEvent): void {
		if (event.isComposing || (event.key !== 'ArrowDown' && event.key !== 'Enter')) {
			return;
		}
		const first = results.querySelector<HTMLElement>('[data-choice]');
		if (first) {
			event.preventDefault();
			if (event.key === 'Enter') {
				first.click();
			} else {
				first.focus();
			}
		}
	}

	function onResultKey(event: KeyboardEvent): void {
		if (event.isComposing) {
			return;
		}
		const control = event.currentTarget;
		if (event.key === 'Enter' && control instanceof HTMLInputElement) {
			event.preventDefault();
			control.click();
		} else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			event.preventDefault();
			const controls = Array.from(results.querySelectorAll<HTMLElement>('[data-choice]'));
			const index = controls.findIndex(item => item === control);
			const next = event.key === 'ArrowDown' ? controls[index + 1] : (controls[index - 1] ?? input);
			next?.focus();
		}
	}
</script>

{#snippet optionContent(option: OptionSourceOption)}
	<span class="suggestion-content">
		<span class="suggestion-title">{option.name || 'Empty'}</span>
		{#if option.description}<span class="suggestion-note">{option.description}</span>{/if}
	</span>
{/snippet}

<div class="mb-choice-picker">
	<div class="search-input-container">
		<input
			type="search"
			aria-label="Search options"
			placeholder="Search options"
			bind:value={search}
			bind:this={input}
			onkeydown={onSearchKey}
		/>
		{#if search}
			<button
				type="button"
				class="search-input-clear-button"
				aria-label="Clear search"
				onclick={() => {
					search = '';
					input.focus();
				}}
			></button>
		{/if}
	</div>
	<div class="suggestion mb-choice-picker-results" bind:this={results}>
		{#each filtered as option (option.value)}
			{#if picker.multiple}
				<label class="suggestion-item mod-complex">
					{@render optionContent(option)}
					<span class="suggestion-aux">
						<input
							type="checkbox"
							data-choice
							checked={selected.has(option.value)}
							onchange={() => choose(option.value)}
							onkeydown={onResultKey}
						/>
					</span>
				</label>
			{:else}
				<button
					type="button"
					class="suggestion-item mod-complex mb-choice-picker-action"
					data-choice
					aria-pressed={selected.has(option.value)}
					onclick={() => choose(option.value)}
					onkeydown={onResultKey}
				>
					{@render optionContent(option)}
					{#if selected.has(option.value)}
						<span class="suggestion-aux"><Icon mb={mb} iconName="check" /></span>
					{/if}
				</button>
			{/if}
		{/each}
		{#if canAdd}
			<button
				type="button"
				class="suggestion-item mod-complex mb-choice-picker-action"
				data-choice
				onclick={() => {
					choose(custom);
					if (picker.multiple) {
						search = '';
						input.focus();
					}
				}}
				onkeydown={onResultKey}
			>
				{picker.multiple ? 'Add' : 'Use'} “{custom}”
			</button>
		{:else if filtered.length === 0}
			<div class="suggestion-empty" role="status">No matching options</div>
		{/if}
	</div>
</div>

<ModalButtonGroup>
	{#if !picker.multiple && picker.canClear}
		<Button onclick={() => choose(null)}>Clear</Button>
	{/if}
	<Button onclick={onClose}>Cancel</Button>
	{#if picker.multiple}
		<Button variant={ButtonStyleType.PRIMARY} disabled={changeCount === 0} onclick={apply}>
			Apply ({changeCount})
		</Button>
	{/if}
</ModalButtonGroup>
