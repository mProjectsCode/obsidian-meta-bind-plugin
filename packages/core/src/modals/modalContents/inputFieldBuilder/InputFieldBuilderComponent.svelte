<script lang="ts">
	import type { MetaBind } from 'meta-bind-core/src';
	import { RenderChildType } from 'meta-bind-core/src/config/APIConfigs';
	import { ButtonStyleType } from 'meta-bind-core/src/config/ButtonConfig';
	import {
		InputFieldArgumentConfigs,
		InputFieldConfigs,
		InputFieldType,
	} from 'meta-bind-core/src/config/FieldConfigs';
	import { getBindingIssue } from 'meta-bind-core/src/fields/inputFields/InputFieldBinding';
	import { InputFieldMountable } from 'meta-bind-core/src/fields/inputFields/InputFieldMountable';
	import type { InputFieldBuilderOptions } from 'meta-bind-core/src/modals/modalContents/inputFieldBuilder/InputFieldBuilder';
	import {
		formatBuilderChoices,
		getBuilderFields,
		getSuggestedInputFields,
		inputFieldTypeLabel,
		propertyToBindTarget,
		readBuilderProperty,
	} from 'meta-bind-core/src/modals/modalContents/inputFieldBuilder/InputFieldBuilder';
	import { P_InputFieldArguments } from 'meta-bind-core/src/parsers/nomParsers/FieldArgumentNomParsers';
	import Button from 'meta-bind-core/src/utils/components/Button.svelte';
	import ModalButtonGroup from 'meta-bind-core/src/utils/components/ModalButtonGroup.svelte';
	import SettingComponent from 'meta-bind-core/src/utils/components/SettingComponent.svelte';
	import { PropAccessType } from 'meta-bind-core/src/utils/prop/PropAccess';
	import { getUUID } from 'meta-bind-core/src/utils/Utils';
	import { untrack } from 'svelte';

	const {
		mb,
		options,
		onClose,
	}: {
		mb: MetaBind;
		options: InputFieldBuilderOptions;
		onClose: () => void;
	} = $props();

	const initial = getBuilderFields(options.declaration);
	const customProperty = ':custom';
	const propertyChoices = options.properties.map(property => ({ property, target: propertyToBindTarget(property) }));
	let target = $state(initial?.target ?? '');
	let customTarget = $state(!!initial?.target && !propertyChoices.some(choice => choice.target === initial.target));
	let type = $state(initial?.type ?? InputFieldType.TEXT);
	let args = $state(initial?.arguments ?? '');
	let choices = $state('');
	let appearance = $state<'' | 'default' | 'plain'>('');
	let raw = $state(options.declaration ?? '');
	let sourceMode = $state(options.declaration !== undefined && initial === undefined);
	let preview: HTMLElement | undefined = $state();
	let previewValue = $state<unknown>();

	const allowedTypes = Object.values(InputFieldType).filter(
		fieldType =>
			fieldType !== InputFieldType.INVALID &&
			(options.placement !== RenderChildType.INLINE || InputFieldConfigs[fieldType].allowInline),
	);
	const supportsChoices = $derived(InputFieldArgumentConfigs.option.allowedFieldTypes.includes(type));
	const supportsPlain = $derived(InputFieldArgumentConfigs.appearance.allowedFieldTypes.includes(type));
	const configuredArguments = $derived.by(() => {
		const parsed = P_InputFieldArguments.thenEof().tryParse(args.trim());
		return new Set(parsed.success ? parsed.value.map(argument => argument.name.value) : []);
	});

	function selectProperty(bind: string): void {
		customTarget = bind === customProperty;
		if (customTarget) {
			target = '';
			return;
		}
		target = bind;
		const suggestions = getSuggestedInputFields(readBuilderProperty(mb, bind, options.filePath));
		type = suggestions.find(fieldType => allowedTypes.includes(fieldType)) ?? InputFieldType.TEXT;
	}

	const propertyValue = $derived(target ? readBuilderProperty(mb, target, options.filePath) : undefined);
	const suggested = $derived(
		getSuggestedInputFields(propertyValue).filter(fieldType => allowedTypes.includes(fieldType)),
	);
	const declaration = $derived.by(() => {
		if (sourceMode) {
			return raw.trim();
		}
		const argumentList = [
			args.trim(),
			supportsChoices ? formatBuilderChoices(choices) : '',
			supportsPlain && appearance && !configuredArguments.has('appearance') ? `appearance(${appearance})` : '',
		].filter(Boolean);
		const argumentsText = argumentList.length ? '(' + argumentList.join(', ') + ')' : '';
		return 'INPUT[' + type + argumentsText + (target.trim() ? ':' + target.trim() : '') + ']';
	});

	const parsed = $derived(mb.inputFieldParser.fromStringAndValidate(declaration, options.filePath, undefined));
	const placement = $derived(
		options.placement ??
			(InputFieldConfigs[parsed.inputFieldType].allowInline && !declaration.includes('\n')
				? RenderChildType.INLINE
				: RenderChildType.BLOCK),
	);
	const issue = $derived.by(() => {
		if (!options.declaration && !target.trim() && !sourceMode) {
			return 'Choose or enter a property to bind.';
		}
		if (!declaration) {
			return 'Enter an input field declaration.';
		}
		if (placement === RenderChildType.INLINE && declaration.includes('\n')) {
			return 'An inline declaration must fit on one line.';
		}
		if (placement === RenderChildType.INLINE && !InputFieldConfigs[parsed.inputFieldType].allowInline) {
			return 'This field requires a code block.';
		}
		return parsed.errorCollection.getErrors()[0]?.message ?? parsed.errorCollection.getWarnings()[0]?.message ?? '';
	});
	const existingValue = $derived.by(() => {
		try {
			return parsed.bindTarget ? mb.metadataManager.read(parsed.bindTarget) : undefined;
		} catch {
			return undefined;
		}
	});
	const writesList = $derived(InputFieldConfigs[parsed.inputFieldType].listValue);
	const bindingIssue = $derived(getBindingIssue(parsed.inputFieldType, existingValue));
	const scalarMismatch = $derived(existingValue !== undefined && !Array.isArray(existingValue) && writesList);
	const storageProperty = $derived(
		parsed.bindTarget?.storageProp.path
			.map((access, index) => {
				if (access.type === PropAccessType.ARRAY) {
					return '[' + access.index + ']';
				}
				const property = propertyToBindTarget(access.prop);
				return index > 0 && !property.startsWith('[') ? '.' + property : property;
			})
			.join(''),
	);

	$effect(() => {
		const container = preview;
		const field = parsed;
		const currentValue = existingValue;
		const currentPlacement = placement;
		if (!container || issue || !!bindingIssue) {
			return;
		}

		return untrack(() => {
			const mountable = new InputFieldMountable(mb, getUUID(), options.filePath, currentPlacement, {
				...field,
				bindTarget: undefined,
			});
			mountable.mount(container);
			const input = mountable.inputField;
			input?.receiveValue(currentValue);
			previewValue = input?.getStoredValue();
			input?.inputSignal?.registerListener({
				callback: () => {
					previewValue = input.getStoredValue();
				},
			});
			return () => mountable.unmount();
		});
	});

	function toggleSource(): void {
		if (sourceMode) {
			const fields = getBuilderFields(raw.trim());
			if (fields) {
				target = fields.target;
				customTarget = !!target && !propertyChoices.some(choice => choice.target === target);
				type = fields.type;
				args = fields.arguments;
				choices = '';
				appearance = '';
				sourceMode = false;
			}
		} else {
			raw = declaration;
			sourceMode = true;
		}
	}
</script>

<div class="mb-input-field-builder">
	{#if sourceMode}
		<SettingComponent name="Declaration" vertical>
			<textarea class="mb-input-builder-textarea" aria-label="Input declaration" rows="5" bind:value={raw}
			></textarea>
		</SettingComponent>
	{:else}
		{#if propertyChoices.length}
			<SettingComponent name="Property" description="The property this field edits.">
				<select
					aria-label="Property"
					class="dropdown"
					value={customTarget ? customProperty : target}
					onchange={event => selectProperty(event.currentTarget.value)}
				>
					<option value="" disabled>Select a property</option>
					{#each propertyChoices as choice (choice.target)}
						<option value={choice.target}>{choice.property}</option>
					{/each}
					<option value={customProperty}>Enter a bind target…</option>
				</select>
			</SettingComponent>
		{/if}
		{#if !propertyChoices.length || customTarget}
			<SettingComponent name="Bind target" description="Use Note#property to edit another note.">
				<input aria-label="Bind target" type="text" placeholder="Property name" bind:value={target} />
			</SettingComponent>
		{/if}
		<SettingComponent name="Field type">
			<select
				aria-label="Field type"
				class="dropdown"
				value={type}
				onchange={event => (type = event.currentTarget.value as InputFieldType)}
			>
				<optgroup label="Suggested">
					{#each suggested as fieldType (fieldType)}<option value={fieldType}>
							{inputFieldTypeLabel(fieldType)}
						</option>{/each}
				</optgroup>
				<optgroup label="Other types">
					{#each allowedTypes.filter(fieldType => !suggested.includes(fieldType)) as fieldType (fieldType)}
						<option value={fieldType}>{inputFieldTypeLabel(fieldType)}</option>
					{/each}
				</optgroup>
			</select>
		</SettingComponent>
		{#if supportsChoices}
			<SettingComponent
				name="Choices"
				description="Enter one choice per line. Use value => label to supply a display label."
				vertical
			>
				<textarea class="mb-input-builder-textarea" aria-label="Choices" rows="3" bind:value={choices}
				></textarea>
			</SettingComponent>
		{/if}
		{#if supportsPlain && !configuredArguments.has('appearance')}
			<SettingComponent name="Appearance">
				<select aria-label="Appearance" class="dropdown" bind:value={appearance}>
					<option value="">Use plugin preference</option>
					<option value="default">Default</option>
					<option value="plain">Plain</option>
				</select>
			</SettingComponent>
		{/if}
		<details class="mb-input-builder-advanced">
			<summary>Advanced</summary>
			<SettingComponent name="Arguments" vertical>
				<textarea class="mb-input-builder-textarea" aria-label="Arguments" rows="2" bind:value={args}
				></textarea>
			</SettingComponent>
		</details>
	{/if}
	{#if issue}
		<p class="setting-item-description" role="status">{issue}</p>
	{:else if bindingIssue}
		<p class="setting-item-description" role="status">{bindingIssue}</p>
	{:else}
		{#if scalarMismatch}
			<p class="setting-item-description" role="status">
				This property holds a single value. Saving this field replaces it with a list.
			</p>
		{/if}
		<SettingComponent name="Preview" vertical>
			<div class="mb-input-builder-preview" bind:this={preview}></div>
			<div class="setting-item-description">
				{#if parsed.bindTarget}
					Writes {writesList ? 'a list' : 'a value'} to
					<code>{storageProperty}</code>{#if parsed.bindTarget.storagePath !== options.filePath}
						in <code>{parsed.bindTarget.storagePath}</code>{/if}. Preview value
					<code>{JSON.stringify(previewValue) ?? 'unset'}</code>.
				{:else}
					Changes are temporary with an unbound field.
				{/if}
			</div>
		</SettingComponent>
	{/if}
</div>

<ModalButtonGroup>
	{#if !sourceMode || getBuilderFields(raw.trim())}
		<Button variant={ButtonStyleType.PLAIN} onclick={toggleSource}>
			{sourceMode ? 'Configure visually' : 'Edit declaration'}
		</Button>
	{/if}
	<Button onclick={onClose}>Cancel</Button>
	<Button
		variant={ButtonStyleType.PRIMARY}
		disabled={!!issue || !!bindingIssue}
		onclick={() => {
			if (options.onSubmit(declaration, placement) !== false) {
				onClose();
			}
		}}
	>
		{options.declaration ? 'Save field' : 'Insert field'}
	</Button>
</ModalButtonGroup>
