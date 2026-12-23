import type { OptionSourceOption } from 'meta-bind-core/src/fields/inputFields/optionSource/OptionSourceTypes';
import type { MBLiteral } from 'meta-bind-core/src/utils/Literal';

export interface TextListOptions {
	kind: 'text';
	placeholder: string;
	limit?: number;
	multiLine: boolean;
}

export interface SuggesterListOptions {
	kind: 'suggester';
	allowOther: boolean;
	getOptions: () => OptionSourceOption[];
}

export type ListControlOptions = TextListOptions | SuggesterListOptions;

export interface ListEditorOptions {
	value: MBLiteral[];
	controls: ListControlOptions;
	onSave: (value: MBLiteral[]) => boolean;
}
