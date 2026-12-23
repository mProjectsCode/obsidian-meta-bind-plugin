import { InputFieldArgumentType, InputFieldType } from 'meta-bind-core/src/config/FieldConfigs';
import { AbstractInputField } from 'meta-bind-core/src/fields/inputFields/AbstractInputField';
import ListComponent from 'meta-bind-core/src/fields/inputFields/fields/List/ListComponent.svelte';
import type { ListControlOptions } from 'meta-bind-core/src/fields/inputFields/fields/List/ListControlOptions';
import type { InputFieldSvelteComponent } from 'meta-bind-core/src/fields/inputFields/InputFieldSvelteWrapper';
import type { MBLiteral } from 'meta-bind-core/src/utils/Literal';
import { parseUnknownToLiteralArray } from 'meta-bind-core/src/utils/Literal';
import { areObjectsEqual } from 'meta-bind-core/src/utils/Utils';

export class ListIPF extends AbstractInputField<MBLiteral[], MBLiteral[]> {
	protected filterValue(value: unknown): MBLiteral[] | undefined {
		return parseUnknownToLiteralArray(value);
	}

	protected getFallbackDefaultValue(): MBLiteral[] {
		return [];
	}

	protected getSvelteComponent(): InputFieldSvelteComponent<MBLiteral[]> {
		return ListComponent as unknown as InputFieldSvelteComponent<MBLiteral[]>;
	}

	protected rawMapValue(value: MBLiteral[]): MBLiteral[] {
		return value;
	}

	protected rawReverseMapValue(value: MBLiteral[]): MBLiteral[] | undefined {
		return value;
	}

	protected getMountArgs(): Record<string, unknown> {
		const controls = this.getControlOptions();
		const type = this.mountable.declaration.inputFieldType;
		const inline = type === InputFieldType.INLINE_LIST || type === InputFieldType.INLINE_LIST_SUGGESTER;
		return { controls, onEditList: inline ? () => this.openEditor(controls) : undefined };
	}

	protected getControlOptions(): ListControlOptions {
		return {
			kind: 'text',
			placeholder: this.mountable.getArgument(InputFieldArgumentType.PLACEHOLDER)?.value ?? 'New Entry...',
			limit: this.mountable.getArgument(InputFieldArgumentType.LIMIT)?.value,
			multiLine: this.mountable.getArgument(InputFieldArgumentType.MULTI_LINE)?.value === true,
		};
	}

	private openEditor(controls: ListControlOptions): void {
		const original = this.getStoredValue();
		this.mb.internal.openListEditor({
			value: this.getValue(),
			controls,
			onSave: updated => {
				if (!this.isMounted() || !areObjectsEqual(original, this.getStoredValue())) {
					return false;
				}
				this.setValue(updated);
				return true;
			},
		});
	}
}
