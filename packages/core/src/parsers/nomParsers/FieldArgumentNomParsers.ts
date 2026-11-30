import type { Parser } from '@lemons_dev/parsinom';
import { P_UTILS, P } from '@lemons_dev/parsinom';
import { InputFieldArgumentType } from 'meta-bind-core/src/config/FieldConfigs';
import type { UnvalidatedFieldArgument } from 'meta-bind-core/src/parsers/FieldDeclaration';
import type { ParsingResultNode } from 'meta-bind-core/src/parsers/nomParsers/GeneralNomParsers';
import {
	createResultNode,
	P_Ident,
	P_SingleQuotedString,
} from 'meta-bind-core/src/parsers/nomParsers/GeneralNomParsers';

export const P_NonStringArgumentValue: Parser<string> = P.regexp(/^[^()',]+/).describe(
	'any character except parentheses, single quotation marks and commas',
);
export const P_ArgumentValue: Parser<ParsingResultNode> = P.or(P_SingleQuotedString, P_NonStringArgumentValue).node(
	createResultNode,
);
const P_ArgumentValueSeparator = P.string(',')
	.describe('argument value separator ","')
	.trim(P_UTILS.optionalWhitespace());
const P_ArgumentSeparator = P.string(',').describe('argument separator ","').trim(P_UTILS.optionalWhitespace());
const P_ArgumentParenL = P.string('(').describe('argument value paren "("');
const P_ArgumentParenR = P.string(')').describe('argument value paren ")"');

export const P_ArgumentValues: Parser<ParsingResultNode[]> = P.separateBy(P_ArgumentValue, P_ArgumentValueSeparator);

const P_FieldArgumentName = P_Ident.node(createResultNode);
const P_FieldArgumentValues = P_ArgumentValues.trim(P_UTILS.optionalWhitespace())
	.wrap(P_ArgumentParenL, P_ArgumentParenR)
	.optional([] as ParsingResultNode[]);

export const P_FieldArgument: Parser<UnvalidatedFieldArgument> = P.sequenceMap(
	(name, value): UnvalidatedFieldArgument => {
		return {
			name: name,
			value: value,
		};
	},
	P_FieldArgumentName,
	P_FieldArgumentValues,
);
export const P_FieldArguments: Parser<UnvalidatedFieldArgument[]> = P.separateBy(P_FieldArgument, P_ArgumentSeparator);

export const OPTIONS_ARGUMENT_NAME = 'options';
export const OPTION_LABEL_SEPARATOR = '=>';

export const P_UnquotedOptionValue = P.regexp(/^(?:(?!=>)[^()',])+/)
	.map(value => value.trimEnd())
	.describe('unquoted option value');
const P_OptionValue = P.or(P_SingleQuotedString, P_UnquotedOptionValue)
	.node(createResultNode)
	.trim(P_UTILS.optionalWhitespace());
const P_OptionEntry = P.sequenceMap(
	(value, label) => (label === undefined ? [value] : [value, label]),
	P_OptionValue,
	P.string(OPTION_LABEL_SEPARATOR).then(P_OptionValue).optional(),
);
const P_OptionsEntries = P_OptionEntry.separateByNotEmpty(P_ArgumentValueSeparator).wrap(
	P_ArgumentParenL,
	P_ArgumentParenR,
);

const P_InputFieldArgument = P_FieldArgumentName.chain(name => {
	if (name.value === OPTIONS_ARGUMENT_NAME) {
		return P_OptionsEntries.map(entries =>
			entries.map(value => ({
				name: { ...name, value: InputFieldArgumentType.OPTION },
				value: value,
			})),
		);
	}

	return P_FieldArgumentValues.map(value => [{ name: name, value: value }]);
});

export const P_InputFieldArguments: Parser<UnvalidatedFieldArgument[]> = P_InputFieldArgument.separateBy(
	P_ArgumentSeparator,
).map(argumentsBySource => argumentsBySource.flat());
