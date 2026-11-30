import type { Parser } from '@lemons_dev/parsinom';
import { P_UTILS, P } from '@lemons_dev/parsinom';
import { P_MetadataPath } from 'meta-bind-core/src/parsers/nomParsers/BindTargetNomParsers';
import {
	OPTION_LABEL_SEPARATOR,
	OPTIONS_ARGUMENT_NAME,
	P_NonStringArgumentValue,
	P_UnquotedOptionValue,
} from 'meta-bind-core/src/parsers/nomParsers/FieldArgumentNomParsers';
import { P_FilePath, P_Ident, P_SingleQuotedString } from 'meta-bind-core/src/parsers/nomParsers/GeneralNomParsers';
import { P_ViewFieldTemplateString } from 'meta-bind-core/src/parsers/nomParsers/ViewFieldNomParsers';
import { Highlight } from 'meta-bind-core/src/parsers/syntaxHighlighting/Highlight';
import { HLPUtils, MB_TokenClass } from 'meta-bind-core/src/parsers/syntaxHighlighting/HLPUtils';

const HLP_Ident = HLPUtils.highlight(P_Ident, MB_TokenClass.IDENT);
const HLP_Keyword = HLPUtils.highlight(P_Ident, MB_TokenClass.KEYWORD);
const HLP_Comma = HLPUtils.highlightStr(',', MB_TokenClass.CONTROL);
const HLP_ParenL = HLPUtils.highlightStr('(', MB_TokenClass.CONTROL);
const HLP_ParenR = HLPUtils.highlightStr(')', MB_TokenClass.CONTROL);
const HLP_BracketL = HLPUtils.highlightStr('[', MB_TokenClass.CONTROL);
const HLP_BracketR = HLPUtils.highlightStr(']', MB_TokenClass.CONTROL);
const HLP_SingleQuotedString = HLPUtils.highlight(P_SingleQuotedString, MB_TokenClass.STRING);

const HLP_NonStringArgumentValue = HLPUtils.highlight(P_NonStringArgumentValue, MB_TokenClass.IDENT);
const HLP_ArgumentValue = P.or(HLP_NonStringArgumentValue, HLP_SingleQuotedString);
const HLP_ArgumentValues = HLPUtils.separateBy(HLP_ArgumentValue, HLP_Comma.trim(P_UTILS.optionalWhitespace()));
const HLP_FieldArgumentValues = HLPUtils.sequence(
	HLP_ParenL,
	HLP_ArgumentValues.trim(P_UTILS.optionalWhitespace()),
	HLP_ParenR,
).optional();
const HLP_FieldArgument = HLPUtils.sequence(HLP_Keyword, HLP_FieldArgumentValues);
const HLP_FieldArguments = HLPUtils.separateBy(HLP_FieldArgument, HLP_Comma.trim(P_UTILS.optionalWhitespace()));

const HLP_OptionValue = P.or(
	HLP_SingleQuotedString,
	HLPUtils.highlight(P_UnquotedOptionValue, MB_TokenClass.IDENT),
).trim(P_UTILS.optionalWhitespace());
const HLP_OptionEntry = HLPUtils.sequence(
	HLP_OptionValue,
	HLPUtils.sequence(HLPUtils.highlightStr(OPTION_LABEL_SEPARATOR, MB_TokenClass.CONTROL), HLP_OptionValue).optional(),
);
const HLP_OptionsEntries = HLPUtils.sequence(HLP_ParenL, HLP_OptionEntry.separateByNotEmpty(HLP_Comma), HLP_ParenR);
const HLP_InputFieldArgument = P_Ident.marker().chain(({ value: name, range }) =>
	(name === OPTIONS_ARGUMENT_NAME ? HLP_OptionsEntries : HLP_FieldArgumentValues).map(highlights => [
		new Highlight(range, MB_TokenClass.KEYWORD),
		...(highlights ?? []),
	]),
);
const HLP_InputFieldArguments = HLPUtils.separateBy(
	HLP_InputFieldArgument,
	HLP_Comma.trim(P_UTILS.optionalWhitespace()),
);

export const HLP_BindTarget: Parser<Highlight[]> = HLPUtils.sequence(
	HLPUtils.sequence(HLP_Ident, HLPUtils.highlightStr('^', MB_TokenClass.CONTROL)).optional(),
	HLPUtils.sequence(
		HLPUtils.highlight(P_FilePath, MB_TokenClass.IDENT),
		HLPUtils.highlightStr('#', MB_TokenClass.CONTROL),
	).optional(),
	HLPUtils.highlight(P_MetadataPath, MB_TokenClass.IDENT),
);

const HLP_InnerInputFieldDeclaration = HLPUtils.sequence(
	HLP_Keyword.trim(P_UTILS.optionalWhitespace()),
	HLPUtils.sequence(HLP_ParenL, HLP_InputFieldArguments.trim(P_UTILS.optionalWhitespace()), HLP_ParenR)
		.trim(P_UTILS.optionalWhitespace())
		.optional(),
	HLPUtils.sequence(
		HLPUtils.highlightStr(':', MB_TokenClass.CONTROL).trim(P_UTILS.optionalWhitespace()),
		HLP_BindTarget,
	)
		.trim(P_UTILS.optionalWhitespace())
		.optional(),
);
const HLP_InnerPartialInputFieldDeclaration = HLPUtils.sequence(
	HLP_Keyword.trim(P_UTILS.optionalWhitespace()).optional(),
	HLPUtils.sequence(HLP_ParenL, HLP_InputFieldArguments.trim(P_UTILS.optionalWhitespace()), HLP_ParenR)
		.trim(P_UTILS.optionalWhitespace())
		.optional(),
	HLPUtils.sequence(
		HLPUtils.highlightStr(':', MB_TokenClass.CONTROL).trim(P_UTILS.optionalWhitespace()),
		HLP_BindTarget,
	)
		.trim(P_UTILS.optionalWhitespace())
		.optional(),
);
export const HLP_InputFieldDeclaration: Parser<Highlight[]> = P.or(
	HLPUtils.sequence(
		HLPUtils.highlightStr('INPUT', MB_TokenClass.CONTROL),
		HLP_BracketL,
		HLP_Ident.trim(P_UTILS.optionalWhitespace()),
		HLP_BracketR.skip(P_UTILS.optionalWhitespace()),
		HLP_BracketL,
		HLP_InnerPartialInputFieldDeclaration,
		HLP_BracketR,
	),
	HLPUtils.sequence(
		HLPUtils.highlightStr('INPUT', MB_TokenClass.CONTROL),
		HLP_BracketL,
		HLP_InnerInputFieldDeclaration,
		HLP_BracketR,
	),
);

const HLP_ViewFieldTemplateString = HLPUtils.highlight(P_ViewFieldTemplateString, MB_TokenClass.IDENT);
const HLP_ViewFieldWrappedBindTarget = HLPUtils.sequence(
	HLPUtils.highlightStr('{', MB_TokenClass.STRING),
	HLP_BindTarget,
	HLPUtils.highlightStr('}', MB_TokenClass.STRING),
);
const HLP_ViewFieldTemplate = HLPUtils.sequence(
	HLP_ViewFieldTemplateString,
	HLPUtils.sequence(HLP_ViewFieldWrappedBindTarget, HLP_ViewFieldTemplateString).many(),
);
const HLP_InnerViewFieldDeclaration = HLPUtils.sequence(
	HLP_Keyword.trim(P_UTILS.optionalWhitespace()).optional(),
	HLPUtils.sequence(HLP_ParenL, HLP_FieldArguments.trim(P_UTILS.optionalWhitespace()).optional(), HLP_ParenR)
		.trim(P_UTILS.optionalWhitespace())
		.optional(),
	HLPUtils.sequence(
		HLPUtils.highlightStr(':', MB_TokenClass.CONTROL).trim(P_UTILS.optionalWhitespace()),
		HLP_BindTarget,
	)
		.trim(P_UTILS.optionalWhitespace())
		.optional(),
);
export const HLP_ViewFieldDeclaration: Parser<Highlight[]> = HLPUtils.sequence(
	HLPUtils.highlightStr('VIEW', MB_TokenClass.CONTROL),
	HLP_BracketL,
	HLP_ViewFieldTemplate,
	HLP_BracketR,
	HLPUtils.sequence(
		HLP_BracketL.skip(P_UTILS.optionalWhitespace()),
		HLP_InnerViewFieldDeclaration,
		HLP_BracketR,
	).optional(),
);
export const HLP_ButtonGroupDeclaration: Parser<Highlight[]> = HLPUtils.sequence(
	HLPUtils.highlightStr('BUTTON', MB_TokenClass.CONTROL),
	HLP_BracketL,
	HLPUtils.separateBy(HLP_Ident, HLP_Comma.trim(P_UTILS.optionalWhitespace())),
	HLP_BracketR,
);
