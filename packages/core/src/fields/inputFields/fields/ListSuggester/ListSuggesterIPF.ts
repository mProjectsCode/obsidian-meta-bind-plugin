import { InputFieldArgumentType } from 'meta-bind-core/src/config/FieldConfigs';
import type { SuggesterListOptions } from 'meta-bind-core/src/fields/inputFields/fields/List/ListControlOptions';
import { ListIPF } from 'meta-bind-core/src/fields/inputFields/fields/List/ListIPF';

export class ListSuggesterIPF extends ListIPF {
	protected getControlOptions(): SuggesterListOptions {
		return {
			kind: 'suggester',
			allowOther: this.mountable.getArgument(InputFieldArgumentType.ALLOW_OTHER)?.value === true,
			getOptions: () =>
				this.mb.internal.getSuggesterOptions(this).map(option => ({
					value: option.value,
					name: option.displayValue,
					description: option.displayDescription,
				})),
		};
	}
}
