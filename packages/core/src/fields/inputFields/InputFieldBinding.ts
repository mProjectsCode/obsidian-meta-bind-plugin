import type { InputFieldType } from 'meta-bind-core/src/config/FieldConfigs';
import { InputFieldConfigs } from 'meta-bind-core/src/config/FieldConfigs';
import { isLiteral } from 'meta-bind-core/src/utils/Literal';

// Check the original metadata before field-specific conversions can discard parts of it.
export function isSupportedInputValue(value: unknown): boolean {
	return value === undefined || (Array.isArray(value) ? value.every(isLiteral) : isLiteral(value));
}

export function getBindingIssue(type: InputFieldType, value: unknown): string | undefined {
	if (!isSupportedInputValue(value)) {
		return 'This property contains structured data. Bind to an individual value instead.';
	}
	if (Array.isArray(value) && !InputFieldConfigs[type].listValue) {
		return 'This property is a list. Choose a list field or bind to an individual item.';
	}
	return undefined;
}
