import type {
	OptionSourceContext,
	OptionSourceFilter,
	OptionSourceOption,
} from 'meta-bind-core/src/fields/inputFields/optionSource/OptionSourceTypes';
import { MDLinkParser } from 'meta-bind-core/src/parsers/MarkdownLinkParser';
import { ErrorLevel, MetaBindArgumentError } from 'meta-bind-core/src/utils/errors/MetaBindErrors';
import { isLiteral, stringifyLiteral } from 'meta-bind-core/src/utils/Literal';

export function resolvePropertyOptions(
	filters: OptionSourceFilter[],
	context: OptionSourceContext,
): OptionSourceOption[] {
	const { mb, filePath = '', scope, onDependency } = context;
	const target = filters.find(filter => filter.name === 'target')?.value;
	const of = filters.find(filter => filter.name === 'of')?.value;
	if (!target || filters.length !== (of === undefined ? 1 : 2)) {
		throw new MetaBindArgumentError({
			errorLevel: ErrorLevel.WARNING,
			effect: 'failed to resolve property options',
			cause: 'expected one target and optionally an of filter pointing to a note-link property',
		});
	}

	let sourcePath = filePath;
	if (of !== undefined) {
		const parent = mb.bindTargetParser.fromStringAndValidate(of, filePath, scope);
		const link = mb.metadataManager.readShortLived(parent);
		onDependency?.(parent);
		if (typeof link !== 'string') {
			return [];
		}

		const parsed = MDLinkParser.isLink(link) ? MDLinkParser.parseLink(link) : undefined;
		if (parsed?.internal === false) {
			return [];
		}
		const linkedPath = mb.file.getPathByName(parsed?.target ?? link, filePath);
		if (!linkedPath) {
			return [];
		}
		sourcePath = linkedPath;
	}

	const bindTarget = mb.bindTargetParser.fromStringAndValidate(target, sourcePath, scope);
	const values = mb.metadataManager.readShortLived(bindTarget);
	onDependency?.(bindTarget);
	if (!Array.isArray(values)) {
		return [];
	}

	return values.filter(isLiteral).map(value => ({
		value,
		name: value === null ? 'None' : stringifyLiteral(value),
	}));
}
