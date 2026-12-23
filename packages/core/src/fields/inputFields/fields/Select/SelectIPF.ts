import type { SelectComponentExports } from 'meta-bind-core/src/fields/inputFields/fields/Select/AbstractSelectIPF';
import { AbstractSelectIPF } from 'meta-bind-core/src/fields/inputFields/fields/Select/AbstractSelectIPF';
import SelectComponent from 'meta-bind-core/src/fields/inputFields/fields/Select/SelectComponent.svelte';
import type { InputFieldSvelteComponent } from 'meta-bind-core/src/fields/inputFields/InputFieldSvelteWrapper';
import type { MBLiteral } from 'meta-bind-core/src/utils/Literal';
import { parseUnknownToLiteral } from 'meta-bind-core/src/utils/Literal';

export class SelectIPF extends AbstractSelectIPF<MBLiteral> {
	protected filterValue(value: unknown): MBLiteral | undefined {
		return parseUnknownToLiteral(value);
	}

	protected getFallbackDefaultValue(): MBLiteral {
		return null;
	}

	protected getSvelteComponent(): InputFieldSvelteComponent<MBLiteral, SelectComponentExports> {
		return SelectComponent as unknown as InputFieldSvelteComponent<MBLiteral, SelectComponentExports>;
	}
}
