import type { InputFieldArgumentConfig } from 'meta-bind-core/src/config/FieldConfigs';
import { InputFieldArgumentConfigs } from 'meta-bind-core/src/config/FieldConfigs';
import { AbstractInputFieldArgument } from 'meta-bind-core/src/fields/fieldArguments/inputFieldArguments/AbstractInputFieldArgument';
import type { ParsingResultNode } from 'meta-bind-core/src/parsers/nomParsers/GeneralNomParsers';
import { ErrorLevel, MetaBindArgumentError } from 'meta-bind-core/src/utils/errors/MetaBindErrors';

export class AppearanceInputFieldArgument extends AbstractInputFieldArgument {
	value: 'default' | 'plain' = 'default';

	_parseValue([node]: ParsingResultNode[]): void {
		const value = node.value.trim();
		if (value !== 'default' && value !== 'plain') {
			throw new MetaBindArgumentError({
				errorLevel: ErrorLevel.WARNING,
				effect: 'Failed to parse input field appearance',
				cause: "Expected 'default' or 'plain'",
			});
		}
		this.value = value;
	}

	getConfig(): InputFieldArgumentConfig {
		return InputFieldArgumentConfigs.appearance;
	}
}
