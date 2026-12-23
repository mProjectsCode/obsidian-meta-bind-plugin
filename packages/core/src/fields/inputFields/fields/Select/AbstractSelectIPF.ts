import { InputFieldArgumentType } from 'meta-bind-core/src/config/FieldConfigs';
import { AbstractInputField } from 'meta-bind-core/src/fields/inputFields/AbstractInputField';
import type { OptionSourceOption } from 'meta-bind-core/src/fields/inputFields/optionSource/OptionSourceTypes';
import { deduplicateOptions } from 'meta-bind-core/src/fields/inputFields/optionSource/OptionSourceUtils';
import { watchOptionSource } from 'meta-bind-core/src/fields/inputFields/optionSource/watchOptionSource';
import type { MBLiteral } from 'meta-bind-core/src/utils/Literal';
import { isLiteral } from 'meta-bind-core/src/utils/Literal';

export interface SelectComponentExports {
	setOptions: (options: OptionSourceOption[]) => void;
}

export abstract class AbstractSelectIPF<Value extends MBLiteral | MBLiteral[]> extends AbstractInputField<
	Value,
	Value,
	SelectComponentExports
> {
	private readonly stopWatching: (() => void)[] = [];
	protected options: OptionSourceOption[] = [];

	protected rawMapValue(value: Value): Value {
		return value;
	}

	protected rawReverseMapValue(value: Value): Value {
		return value;
	}

	protected getValueNotice(): string {
		if (!this.mountable.hasArgument(InputFieldArgumentType.OPTION_SOURCE)) {
			return '';
		}
		const value = this.getStoredValue();
		const values = Array.isArray(value)
			? value.filter(isLiteral)
			: isLiteral(value) && value !== null
				? [value]
				: [];
		const allowed = new Set(this.options.map(option => option.value));
		return values.some(item => !allowed.has(item)) ? 'Saved selection is outside the available choices.' : '';
	}

	protected getMountArgs(): Record<string, unknown> {
		return { options: this.options };
	}

	protected onMount(targetEl: HTMLElement): void {
		const staticOptions = this.mountable.getArguments(InputFieldArgumentType.OPTION);
		const sources = this.mountable.getArguments(InputFieldArgumentType.OPTION_SOURCE);
		const resolved: OptionSourceOption[][] = [];
		const update = () => {
			this.options = deduplicateOptions([...staticOptions, ...resolved.flat()]);
			this.svelteWrapper?.getInstance()?.setOptions(this.options);
			this.updatePresentation();
		};

		for (const [index, source] of sources.entries()) {
			this.stopWatching.push(
				watchOptionSource(this.mountable, source, options => {
					resolved[index] = options;
					if (this.svelteWrapper) {
						update();
					}
				}),
			);
		}
		update();
		super.onMount(targetEl);
	}

	protected onUnmount(): void {
		for (const stop of this.stopWatching.splice(0)) {
			stop();
		}
		super.onUnmount();
	}
}
