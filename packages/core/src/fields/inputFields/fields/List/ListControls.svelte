<script lang="ts">
	import type { MetaBind } from 'meta-bind-core/src';
	import { ButtonStyleType } from 'meta-bind-core/src/config/ButtonConfig';
	import type {
		ListControlOptions,
		SuggesterListOptions,
	} from 'meta-bind-core/src/fields/inputFields/fields/List/ListControlOptions';
	import { applySelectionChanges } from 'meta-bind-core/src/fields/inputFields/optionSource/OptionSourceUtils';
	import Button from 'meta-bind-core/src/utils/components/Button.svelte';
	import Icon from 'meta-bind-core/src/utils/components/Icon.svelte';
	import LiteralRenderComponent from 'meta-bind-core/src/utils/components/LiteralRenderComponent.svelte';
	import type { ContextMenuItemDefinition } from 'meta-bind-core/src/utils/IContextMenu';
	import type { MBLiteral } from 'meta-bind-core/src/utils/Literal';
	import { stringifyLiteral } from 'meta-bind-core/src/utils/Literal';
	import { areObjectsEqual } from 'meta-bind-core/src/utils/Utils';

	const {
		mb,
		value,
		controls,
		onValueChange,
		onEditList,
	}: {
		mb: MetaBind;
		value: MBLiteral[];
		controls: ListControlOptions;
		onValueChange: (value: MBLiteral[]) => void;
		onEditList?: () => void;
	} = $props();

	const inline = $derived(onEditList !== undefined);
	const changeLabel = $derived(controls.kind === 'text' ? 'Edit item' : 'Change item');
	const editLabel = 'Edit list';
	let newItem = $state('');

	function addTextItem(): void {
		if (newItem) {
			onValueChange([...value, newItem]);
			newItem = '';
		}
	}

	function selectItems(options: SuggesterListOptions): void {
		mb.internal.openChoicePicker({
			options: options.getOptions(),
			allowOther: options.allowOther,
			multiple: true,
			value,
			onApply: (added, removed) => {
				if (added.length || removed.length) {
					onValueChange(applySelectionChanges(value, added, removed));
				}
			},
		});
	}

	function changeItem(index: number): void {
		const original = value[index];
		if (original === undefined) {
			return;
		}
		const onSelect = (replacement: MBLiteral): void => {
			if (value[index] === original) {
				onValueChange(value.with(index, replacement));
			}
		};
		if (controls.kind === 'text') {
			mb.internal.openTextPromptModal({
				title: 'Edit item',
				subTitle: 'Edit the value of a list item.',
				value: stringifyLiteral(original),
				multiline: controls.multiLine,
				onSubmit: onSelect,
				onCancel: () => {},
			});
		} else {
			mb.internal.openChoicePicker({
				options: controls.getOptions(),
				allowOther: controls.allowOther,
				multiple: false,
				value: original,
				onSelect,
			});
		}
	}

	function remove(index: number): void {
		onValueChange(value.toSpliced(index, 1));
	}

	function move(index: number, to: number): void {
		const updated = value.slice();
		[updated[index], updated[to]] = [updated[to], updated[index]];
		onValueChange(updated);
	}

	function showActions(event: MouseEvent, index: number): void {
		const selected = value;
		const whenUnchanged = (action: () => void) => () => {
			if (areObjectsEqual(selected, value)) {
				action();
			}
		};
		const actions: ContextMenuItemDefinition[] = [];
		if (index > 0) {
			actions.push({
				name: 'Move earlier',
				icon: 'arrow-up',
				onclick: whenUnchanged(() => move(index, index - 1)),
			});
		}
		if (index < value.length - 1) {
			actions.push({
				name: 'Move later',
				icon: 'arrow-down',
				onclick: whenUnchanged(() => move(index, index + 1)),
			});
		}
		actions.push(
			{ name: changeLabel, icon: 'pencil', onclick: whenUnchanged(() => changeItem(index)) },
			{ name: 'Remove item', icon: 'x', warning: true, onclick: whenUnchanged(() => remove(index)) },
		);
		mb.internal.createContextMenu(actions).showWithEvent(event);
	}

	function clearList(): void {
		const original = value;
		mb.internal.openConfirmModal({
			title: 'Clear list',
			message: 'Remove all items from this list?',
			confirmText: 'Clear list',
			onConfirm: () => {
				if (areObjectsEqual(original, value)) {
					onValueChange([]);
				} else {
					mb.internal.showNotice('The list changed before it could be cleared.');
				}
			},
		});
	}

	function getLimitString(length: number, limit: number): string {
		const limitString = limit.toString();
		return length.toString().padStart(limitString.length, '0') + '/' + limitString;
	}
</script>

{#snippet action(label: string, icon: string, onclick: () => void, disabled = false)}
	<button type="button" class="clickable-icon" aria-label={label} title={label} onclick={onclick} disabled={disabled}>
		<Icon mb={mb} iconName={icon} />
	</button>
{/snippet}

<div class={inline ? 'mb-inline-list' : 'mb-list-items'} role="list">
	{#each value as entry, i (i)}
		<div
			class={inline ? 'mb-inline-list-item' : 'mb-list-item'}
			oncontextmenu={event => showActions(event, i)}
			role="listitem"
			data-value={stringifyLiteral(entry)}
		>
			<LiteralRenderComponent value={entry}></LiteralRenderComponent>
			{#if !inline}
				<span class="mb-choice-item-actions">
					{#if value.length > 1}
						{@render action('Move item earlier', 'arrow-up', () => move(i, i - 1), i === 0)}
						{@render action('Move item later', 'arrow-down', () => move(i, i + 1), i === value.length - 1)}
					{/if}
					{@render action(changeLabel, 'pencil', () => changeItem(i))}
					{@render action('Remove item', 'x', () => remove(i))}
				</span>
			{/if}
		</div>
	{:else}
		{#if !inline}<span class="mb-list-empty">Empty</span>{/if}
	{/each}
</div>
{#if onEditList}
	<button
		class="clickable-icon mb-inline-list-edit"
		type="button"
		aria-label={editLabel}
		title={editLabel}
		aria-haspopup="dialog"
		onclick={onEditList}
	>
		<Icon mb={mb} iconName="pencil" />
	</button>
{:else}
	<div class="mb-list-input">
		{#if controls.kind === 'text'}
			{#if controls.multiLine}
				<textarea
					aria-label="New item"
					placeholder={controls.placeholder}
					bind:value={newItem}
					maxlength={controls.limit}></textarea>
			{:else}
				<input
					type="text"
					aria-label="New item"
					placeholder={controls.placeholder}
					bind:value={newItem}
					maxlength={controls.limit}
					onkeyup={event => {
						if (event.key === 'Enter' && !event.isComposing) {
							addTextItem();
						}
					}}
				/>
			{/if}
			{#if controls.limit !== undefined}
				<span
					class={[
						'mb-content-limit-indicator',
						{ 'mb-content-limit-indicator-overflow': newItem.length > controls.limit },
					]}
				>
					{getLimitString(newItem.length, controls.limit)}
				</span>
			{/if}
		{/if}
		<div class="mb-list-actions">
			{#if value.length}
				<Button variant={ButtonStyleType.DESTRUCTIVE} onclick={clearList}>Clear list</Button>
			{/if}
			{#if controls.kind === 'text'}
				<Button disabled={!newItem} onclick={addTextItem}>Add item</Button>
			{:else}
				<Button onclick={() => selectItems(controls)}>Select items</Button>
			{/if}
		</div>
	</div>
{/if}
