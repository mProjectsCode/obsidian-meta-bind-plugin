import type { MetaBind } from 'meta-bind-core/src';
import type { RenderChildType } from 'meta-bind-core/src/config/APIConfigs';
import { InputFieldType } from 'meta-bind-core/src/config/FieldConfigs';
import { isSupportedInputValue } from 'meta-bind-core/src/fields/inputFields/InputFieldBinding';
import { P_Ident } from 'meta-bind-core/src/parsers/nomParsers/GeneralNomParsers';
import { P_InputFieldDeclaration } from 'meta-bind-core/src/parsers/nomParsers/InputFieldNomParsers';
import { z } from 'zod';

const date = z.iso.date();
const localDateTime = z.iso.datetime({ local: true });

export interface InputFieldBuilderOptions {
	filePath: string;
	properties: string[];
	declaration?: string;
	placement?: RenderChildType;
	onSubmit: (declaration: string, placement: RenderChildType) => boolean | void;
}

export function getBuilderFields(declaration: string | undefined) {
	if (!declaration) {
		return undefined;
	}
	const parsed = P_InputFieldDeclaration.tryParse(declaration);
	if (!parsed.success || parsed.value.templateName) {
		return undefined;
	}
	const typeNode = parsed.value.inputFieldType;
	const type = Object.values(InputFieldType).find(fieldType => fieldType === typeNode?.value);
	if (type === undefined || type === InputFieldType.INVALID || !typeNode?.position) {
		return undefined;
	}

	const bindTarget = parsed.value.bindTarget;
	const bindStart = (bindTarget?.storageType ?? bindTarget?.storagePath ?? bindTarget?.storageProp[0]?.prop)?.position
		?.from;
	const argumentEnd =
		bindStart === undefined ? declaration.lastIndexOf(']') : declaration.lastIndexOf(':', bindStart);
	const args = declaration.slice(typeNode.position.to, argumentEnd).trim();
	return {
		type,
		arguments: args.slice(1, -1),
		target: bindStart === undefined ? '' : declaration.slice(bindStart, -1).trim(),
	};
}

export function propertyToBindTarget(property: string): string {
	if (P_Ident.thenEof().tryParse(property).success) {
		return property;
	}
	return '["' + property.replaceAll('\\', '\\\\').replaceAll('"', '\\"') + '"]';
}

export function getSuggestedInputFields(value: unknown): InputFieldType[] {
	if (!isSupportedInputValue(value)) {
		return [];
	}
	if (Array.isArray(value)) {
		return [
			InputFieldType.INLINE_LIST,
			InputFieldType.INLINE_LIST_SUGGESTER,
			InputFieldType.MULTI_SELECT,
			InputFieldType.LIST,
		];
	}
	if (typeof value === 'boolean') {
		return [InputFieldType.TOGGLE];
	}
	if (typeof value === 'number') {
		return [InputFieldType.NUMBER, InputFieldType.SLIDER];
	}
	if (typeof value === 'string') {
		if (date.safeParse(value).success) {
			return [InputFieldType.DATE, InputFieldType.DATE_PICKER, InputFieldType.TEXT];
		}
		// datetime-local cannot represent a time zone.
		if (!value.endsWith('Z') && localDateTime.safeParse(value).success) {
			return [InputFieldType.DATE_TIME, InputFieldType.TEXT];
		}
	}
	return [InputFieldType.TEXT, InputFieldType.INLINE_SELECT, InputFieldType.SUGGESTER, InputFieldType.TEXT_AREA];
}

export function inputFieldTypeLabel(type: InputFieldType): string {
	return type[0].toUpperCase() + type.slice(1).replace(/[A-Z]/g, letter => ' ' + letter.toLowerCase());
}

export function readBuilderProperty(mb: MetaBind, bind: string, filePath: string): unknown {
	try {
		return mb.metadataManager.read(mb.bindTargetParser.fromStringAndValidate(bind, filePath));
	} catch {
		return undefined;
	}
}

export function formatBuilderChoices(choices: string): string {
	const entries: string[] = [];
	for (const line of choices
		.split('\n')
		.map(value => value.trim())
		.filter(Boolean)) {
		const arrow = line.indexOf('=>');
		const value = (arrow < 0 ? line : line.slice(0, arrow)).trim();
		const label = arrow < 0 ? '' : line.slice(arrow + 2).trim();
		if (value) {
			entries.push(label ? quoteArgument(value) + ' => ' + quoteArgument(label) : quoteArgument(value));
		}
	}
	return entries.length ? 'options(' + entries.join(', ') + ')' : '';
}

function quoteArgument(value: string): string {
	return "'" + value.replaceAll('\\', '\\\\').replaceAll("'", "\\'") + "'";
}
