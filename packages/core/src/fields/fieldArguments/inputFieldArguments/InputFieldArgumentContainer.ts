import type {
	InputFieldArgumentConfig,
	InputFieldArgumentType,
	InputFieldType,
} from 'meta-bind-core/src/config/FieldConfigs';
import { AbstractFieldArgumentContainer } from 'meta-bind-core/src/fields/fieldArguments/AbstractFieldArgumentContainer';
import type { InputFieldArgumentMapType } from 'meta-bind-core/src/fields/fieldArguments/inputFieldArguments/InputFieldArgumentFactory';

export class InputFieldArgumentContainer extends AbstractFieldArgumentContainer<
	InputFieldType,
	InputFieldArgumentType,
	InputFieldArgumentConfig
> {
	getAll<T extends InputFieldArgumentType>(name: T): NonNullable<InputFieldArgumentMapType<T>>[] {
		// The base container filters by the same argument type used by the constructor map.
		return super.getAll(name) as NonNullable<InputFieldArgumentMapType<T>>[];
	}

	get<T extends InputFieldArgumentType>(name: T): InputFieldArgumentMapType<T> | undefined {
		return this.getAll(name).at(0);
	}
}
