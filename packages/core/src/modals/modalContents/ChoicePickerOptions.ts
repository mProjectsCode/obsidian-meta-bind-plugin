import type { OptionSourceOption } from 'meta-bind-core/src/fields/inputFields/optionSource/OptionSourceTypes';
import type { MBLiteral } from 'meta-bind-core/src/utils/Literal';

export type ChoicePickerOptions = {
	options: OptionSourceOption[];
	allowOther: boolean;
} & (
	| {
			multiple: true;
			value: MBLiteral[];
			onApply: (added: MBLiteral[], removed: MBLiteral[]) => void;
	  }
	| { multiple: false; value: MBLiteral; canClear?: boolean; onSelect: (value: MBLiteral) => void }
);
