import { RenderChildType } from 'meta-bind-core/src/config/APIConfigs';

/**
 * The location of an input field declaration in a note.
 */
export interface InputFieldTextRange {
	from: number;
	to: number;
	declaration: string;
	placement: RenderChildType;
	prefix: string;
}

/**
 * Detect the line ending used by a note.
 */
export function getLineEnding(source: string): string {
	return source.includes('\r\n') ? '\r\n' : '\n';
}

function getBlockBodyStart(source: string, lineEnd: number): number {
	if (source.startsWith('\r\n', lineEnd)) {
		return lineEnd + 2;
	}
	const character = source[lineEnd];
	return character === '\n' || character === '\r' ? lineEnd + 1 : lineEnd;
}

/**
 * Find the input field declaration at the given cursor offset.
 * Supports both `meta-bind` code blocks and inline code spans.
 */
export function findInputFieldTextRange(source: string, cursor: number): InputFieldTextRange | undefined {
	let opening: RegExpExecArray | undefined;
	for (const fence of source.matchAll(/^((?:[ \t]*>[ \t]*)*[ \t]*)(`{3,}|~{3,})(.*)$/gm)) {
		const start = fence.index;
		if (!opening) {
			if (start > cursor) {
				break;
			}
			if (fence[2][0] === '`' && fence[3].includes('`')) {
				continue;
			}
			opening = fence;
			continue;
		}
		const closing = fence[2][0] === opening[2][0] && fence[2].length >= opening[2].length && !fence[3].trim();
		if (!closing) {
			continue;
		}
		if (cursor <= start + fence[0].length) {
			if (opening[3].trim() !== 'meta-bind') {
				return undefined;
			}
			const from = getBlockBodyStart(source, opening.index + opening[0].length);
			const prefix = opening[1];
			const quoteCount = [...prefix].filter(char => char === '>').length;
			const quotePrefix = new RegExp('^(?:[ \\t]*>[ \\t]?)' + '{' + quoteCount + '}');
			const declaration = source
				.slice(from, start)
				.split(/\r\n|\r|\n/)
				.map(line => line.replace(quotePrefix, ''))
				.join('\n')
				.trim();
			if (declaration.startsWith('INPUT[')) {
				return { from, to: start, declaration, placement: RenderChildType.BLOCK, prefix };
			}
			return undefined;
		}
		opening = undefined;
	}
	if (opening) {
		return undefined;
	}

	const fromLine = source.lastIndexOf('\n', cursor - 1) + 1;
	const nextLine = source.indexOf('\n', cursor);
	const line = source.slice(fromLine, nextLine === -1 ? undefined : nextLine);
	const delimiters = Array.from(line.matchAll(/`+/g));
	for (let i = 0; i < delimiters.length; i++) {
		const start = delimiters[i];
		const backslashes = line.slice(0, start.index).match(/\\+$/)?.[0].length ?? 0;
		// A backslash can escape the first backtick of an opening run.
		const openLength = start[0].length - (backslashes % 2);
		if (!openLength) {
			continue;
		}
		const endIndex = delimiters.findIndex((end, index) => index > i && end[0].length === openLength);
		if (endIndex === -1) {
			continue;
		}
		const end = delimiters[endIndex];
		const from = fromLine + start.index + (backslashes % 2);
		const to = fromLine + end.index + end[0].length;
		const declaration = line.slice(start.index + start[0].length, end.index).trim();
		if (from <= cursor && cursor <= to && declaration.startsWith('INPUT[')) {
			return { from, to, declaration, placement: RenderChildType.INLINE, prefix: '' };
		}
		i = endIndex;
	}
	return undefined;
}
