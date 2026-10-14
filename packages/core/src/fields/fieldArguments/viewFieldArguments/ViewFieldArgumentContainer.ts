import type {
	ViewFieldArgumentConfig,
	ViewFieldArgumentType,
	ViewFieldType,
} from 'meta-bind-core/src/config/FieldConfigs';
import { AbstractFieldArgumentContainer } from 'meta-bind-core/src/fields/fieldArguments/AbstractFieldArgumentContainer';
import type { ViewFieldArgumentMapType } from 'meta-bind-core/src/fields/fieldArguments/viewFieldArguments/ViewFieldArgumentFactory';

export class ViewFieldArgumentContainer extends AbstractFieldArgumentContainer<
	ViewFieldType,
	ViewFieldArgumentType,
	ViewFieldArgumentConfig
> {
	getAll<T extends ViewFieldArgumentType>(name: T): NonNullable<ViewFieldArgumentMapType<T>>[] {
		// The base container filters by the same argument type used by the constructor map.
		return super.getAll(name) as NonNullable<ViewFieldArgumentMapType<T>>[];
	}

	get<T extends ViewFieldArgumentType>(name: T): ViewFieldArgumentMapType<T> | undefined {
		return this.getAll(name).at(0);
	}
}
