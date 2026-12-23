import { InputFieldArgumentType } from 'meta-bind-core/src/config/FieldConfigs';
import { AddLabelsInputFieldArgument } from 'meta-bind-core/src/fields/fieldArguments/inputFieldArguments/arguments/AddLabelsInputFieldArgument';
import { AllowOtherInputFieldArgument } from 'meta-bind-core/src/fields/fieldArguments/inputFieldArguments/arguments/AllowOtherInputFieldArgument';
import { AppearanceInputFieldArgument } from 'meta-bind-core/src/fields/fieldArguments/inputFieldArguments/arguments/AppearanceInputFieldArgument';
import { ClassInputFieldArgument } from 'meta-bind-core/src/fields/fieldArguments/inputFieldArguments/arguments/ClassInputFieldArgument';
import { DefaultValueInputFieldArgument } from 'meta-bind-core/src/fields/fieldArguments/inputFieldArguments/arguments/DefaultValueInputFieldArgument';
import { LimitInputFieldArgument } from 'meta-bind-core/src/fields/fieldArguments/inputFieldArguments/arguments/LimitInputFieldArgument';
import { MaxValueInputFieldArgument } from 'meta-bind-core/src/fields/fieldArguments/inputFieldArguments/arguments/MaxValueInputFieldArgument';
import { MinValueInputFieldArgument } from 'meta-bind-core/src/fields/fieldArguments/inputFieldArguments/arguments/MinValueInputFieldArgument';
import { MultiLineInputFieldArgument } from 'meta-bind-core/src/fields/fieldArguments/inputFieldArguments/arguments/MultiLineInputFieldArgument';
import { OffValueInputFieldArgument } from 'meta-bind-core/src/fields/fieldArguments/inputFieldArguments/arguments/OffValueInputFieldArgument';
import { OnValueInputFieldArgument } from 'meta-bind-core/src/fields/fieldArguments/inputFieldArguments/arguments/OnValueInputFieldArgument';
import { OptionInputFieldArgument } from 'meta-bind-core/src/fields/fieldArguments/inputFieldArguments/arguments/OptionInputFieldArgument';
import { OptionQueryInputFieldArgument } from 'meta-bind-core/src/fields/fieldArguments/inputFieldArguments/arguments/OptionQueryInputFieldArgument';
import { OptionSourceInputFieldArgument } from 'meta-bind-core/src/fields/fieldArguments/inputFieldArguments/arguments/OptionSourceInputFieldArgument';
import { PlaceholderInputFieldArgument } from 'meta-bind-core/src/fields/fieldArguments/inputFieldArguments/arguments/PlaceholderInputFieldArgument';
import { ShowcaseInputFieldArgument } from 'meta-bind-core/src/fields/fieldArguments/inputFieldArguments/arguments/ShowcaseInputFieldArgument';
import { StepSizeValueInputFieldArgument } from 'meta-bind-core/src/fields/fieldArguments/inputFieldArguments/arguments/StepSizeValueInputFieldArgument';
import { TitleInputFieldArgument } from 'meta-bind-core/src/fields/fieldArguments/inputFieldArguments/arguments/TitleInputFieldArgument';
import { UseLinksInputFieldArgument } from 'meta-bind-core/src/fields/fieldArguments/inputFieldArguments/arguments/UseLinksInputFieldArgument';
import { ErrorLevel, MetaBindParsingError } from 'meta-bind-core/src/utils/errors/MetaBindErrors';

export const INPUT_FIELD_ARGUMENT_MAP = {
	[InputFieldArgumentType.CLASS]: ClassInputFieldArgument,
	[InputFieldArgumentType.ADD_LABELS]: AddLabelsInputFieldArgument,
	[InputFieldArgumentType.MIN_VALUE]: MinValueInputFieldArgument,
	[InputFieldArgumentType.MAX_VALUE]: MaxValueInputFieldArgument,
	[InputFieldArgumentType.STEP_SIZE]: StepSizeValueInputFieldArgument,
	[InputFieldArgumentType.OPTION]: OptionInputFieldArgument,
	[InputFieldArgumentType.TITLE]: TitleInputFieldArgument,
	[InputFieldArgumentType.OPTION_QUERY]: OptionQueryInputFieldArgument,
	[InputFieldArgumentType.OPTION_SOURCE]: OptionSourceInputFieldArgument,
	[InputFieldArgumentType.SHOWCASE]: ShowcaseInputFieldArgument,
	[InputFieldArgumentType.OFF_VALUE]: OffValueInputFieldArgument,
	[InputFieldArgumentType.ON_VALUE]: OnValueInputFieldArgument,
	[InputFieldArgumentType.DEFAULT_VALUE]: DefaultValueInputFieldArgument,
	[InputFieldArgumentType.PLACEHOLDER]: PlaceholderInputFieldArgument,
	[InputFieldArgumentType.USE_LINKS]: UseLinksInputFieldArgument,
	[InputFieldArgumentType.LIMIT]: LimitInputFieldArgument,
	[InputFieldArgumentType.ALLOW_OTHER]: AllowOtherInputFieldArgument,
	[InputFieldArgumentType.MULTI_LINE]: MultiLineInputFieldArgument,
	[InputFieldArgumentType.APPEARANCE]: AppearanceInputFieldArgument,
} as const;

export type InputFieldArgumentMapType<T extends InputFieldArgumentType> =
	T extends keyof typeof INPUT_FIELD_ARGUMENT_MAP ? InstanceType<(typeof INPUT_FIELD_ARGUMENT_MAP)[T]> : undefined;

export type InputFieldArgumentConstructorMapType<T extends InputFieldArgumentType> =
	T extends keyof typeof INPUT_FIELD_ARGUMENT_MAP ? (typeof INPUT_FIELD_ARGUMENT_MAP)[T] : undefined;

export class InputFieldArgumentFactory {
	static createInputFieldArgument(
		argumentIdentifier: InputFieldArgumentType,
	): NonNullable<InputFieldArgumentMapType<typeof argumentIdentifier>> {
		if (argumentIdentifier in INPUT_FIELD_ARGUMENT_MAP) {
			const inputFieldConstructor: InputFieldArgumentConstructorMapType<typeof argumentIdentifier> =
				INPUT_FIELD_ARGUMENT_MAP[argumentIdentifier as keyof typeof INPUT_FIELD_ARGUMENT_MAP];

			if (inputFieldConstructor) {
				return new inputFieldConstructor();
			}
		}

		throw new MetaBindParsingError({
			errorLevel: ErrorLevel.WARNING,
			effect: 'can not crate input field argument',
			cause: `unknown argument '${argumentIdentifier}'`,
		});
	}
}
