import { InputFieldArgumentType } from 'meta-bind-core/src/config/FieldConfigs';
import { AbstractInputField } from 'meta-bind-core/src/fields/inputFields/AbstractInputField';
import SuggesterComponent from 'meta-bind-core/src/fields/inputFields/fields/Suggester/SuggesterComponent.svelte';
import type { InputFieldSvelteComponent } from 'meta-bind-core/src/fields/inputFields/InputFieldSvelteWrapper';
import type { MBLiteral } from 'meta-bind-core/src/utils/Literal';
import { parseUnknownToLiteral } from 'meta-bind-core/src/utils/Literal';

export class SuggesterIPF extends AbstractInputField<MBLiteral, MBLiteral> {
	protected filterValue(value: unknown): MBLiteral | undefined {
		return parseUnknownToLiteral(value);
	}

	protected getFallbackDefaultValue(): MBLiteral {
		return null;
	}

	protected getSvelteComponent(): InputFieldSvelteComponent<MBLiteral> {
		return SuggesterComponent as unknown as InputFieldSvelteComponent<MBLiteral>;
	}

	protected rawMapValue(value: MBLiteral): MBLiteral {
		return value;
	}

	protected rawReverseMapValue(value: MBLiteral): MBLiteral | undefined {
		return value;
	}

	protected getMountArgs(): Record<string, unknown> {
		return {
			showSuggester: () => this.openModal(),
		};
	}

	openModal(): void {
		const allowOther = this.mountable.getArgument(InputFieldArgumentType.ALLOW_OTHER)?.value === true;
		const onSelect = (value: MBLiteral): void => {
			if (this.isMounted()) {
				this.setValue(value);
			}
		};

		if (allowOther) {
			this.mb.internal.openChoicePicker({
				options: this.mb.internal.getSuggesterOptions(this).map(option => ({
					value: option.value,
					name: option.displayValue,
					description: option.displayDescription,
				})),
				allowOther,
				multiple: false,
				value: this.getValue(),
				canClear: true,
				onSelect,
			});
		} else {
			this.mb.internal.openSuggesterModal(this, selected => onSelect(selected.value));
		}
	}
}
