import MultiSelectComponent from 'meta-bind-core/src/fields/inputFields/fields/MultiSelect/MultiSelectComponent.svelte';
import type { SelectComponentExports } from 'meta-bind-core/src/fields/inputFields/fields/Select/AbstractSelectIPF';
import { AbstractSelectIPF } from 'meta-bind-core/src/fields/inputFields/fields/Select/AbstractSelectIPF';
import type { InputFieldSvelteComponent } from 'meta-bind-core/src/fields/inputFields/InputFieldSvelteWrapper';
import type { MBLiteral } from 'meta-bind-core/src/utils/Literal';
import { parseUnknownToLiteralArray } from 'meta-bind-core/src/utils/Literal';

export class MultiSelectIPF extends AbstractSelectIPF<MBLiteral[]> {
	protected filterValue(value: unknown): MBLiteral[] | undefined {
		return parseUnknownToLiteralArray(value);
	}

	protected getFallbackDefaultValue(): MBLiteral[] {
		return [];
	}

	protected getSvelteComponent(): InputFieldSvelteComponent<MBLiteral[], SelectComponentExports> {
		return MultiSelectComponent as unknown as InputFieldSvelteComponent<MBLiteral[], SelectComponentExports>;
	}
}
