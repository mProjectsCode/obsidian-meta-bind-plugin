import { ViewFieldArgumentType } from 'meta-bind-core/src/config/FieldConfigs';
import { ClassViewFieldArgument } from 'meta-bind-core/src/fields/fieldArguments/viewFieldArguments/argumnets/ClassViewFieldArgument';
import { HiddenViewFieldArgument } from 'meta-bind-core/src/fields/fieldArguments/viewFieldArguments/argumnets/HiddenViewFieldArgument';
import { RenderMarkdownViewFieldArgument } from 'meta-bind-core/src/fields/fieldArguments/viewFieldArguments/argumnets/RenderMarkdownViewFieldArgument';
import { ErrorLevel, MetaBindParsingError } from 'meta-bind-core/src/utils/errors/MetaBindErrors';

/**
 * Maps the view field argument types to the view field constructors.
 * Add new view field arguments here.
 */
export const VIEW_FIELD_ARGUMENT_MAP = {
	[ViewFieldArgumentType.RENDER_MARKDOWN]: RenderMarkdownViewFieldArgument,
	[ViewFieldArgumentType.HIDDEN]: HiddenViewFieldArgument,
	[ViewFieldArgumentType.CLASS]: ClassViewFieldArgument,
} as const;

export type ViewFieldArgumentMapType<T extends ViewFieldArgumentType> = T extends keyof typeof VIEW_FIELD_ARGUMENT_MAP
	? InstanceType<(typeof VIEW_FIELD_ARGUMENT_MAP)[T]>
	: undefined;

export type ViewFieldArgumentConstructorMapType<T extends ViewFieldArgumentType> =
	T extends keyof typeof VIEW_FIELD_ARGUMENT_MAP ? (typeof VIEW_FIELD_ARGUMENT_MAP)[T] : undefined;

export class ViewFieldArgumentFactory {
	static createViewFieldArgument(
		argumentIdentifier: ViewFieldArgumentType,
	): NonNullable<ViewFieldArgumentMapType<typeof argumentIdentifier>> {
		if (argumentIdentifier in VIEW_FIELD_ARGUMENT_MAP) {
			const viewFieldConstructor: ViewFieldArgumentConstructorMapType<typeof argumentIdentifier> =
				VIEW_FIELD_ARGUMENT_MAP[argumentIdentifier as keyof typeof VIEW_FIELD_ARGUMENT_MAP];

			if (viewFieldConstructor) {
				return new viewFieldConstructor();
			}
		}

		throw new MetaBindParsingError({
			errorLevel: ErrorLevel.WARNING,
			effect: 'can not crate view field argument',
			cause: `unknown argument '${argumentIdentifier}'`,
		});
	}
}
