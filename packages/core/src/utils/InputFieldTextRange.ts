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

interface Fence {
	start: number;
	end: number;
	prefix: string;
	marker: string;
	info: string;
}

function* codeFences(source: string): Generator<Fence> {
	for (const match of source.matchAll(/^([ \t>]*)(`{3,}|~{3,})(.*)$/gm)) {
		const [line, prefix, marker, info] = match;
		// Backticks in the info string indicate a possible inline code span.
		if (marker.startsWith('`') && info.includes('`')) {
			continue;
		}
		yield { start: match.index, end: match.index + line.length, prefix, marker, info: info.trim() };
	}
}

function stripQuotePrefix(line: string, depth: number): string {
	let remaining = line;
	for (let level = 0; level < depth; level++) {
		const quote = remaining.match(/^[ \t]*>[ \t]?/);
		if (!quote) {
			return line;
		}
		remaining = remaining.slice(quote[0].length);
	}
	return remaining;
}

function blockField(source: string, opening: Fence, closing: Fence): InputFieldTextRange | undefined {
	if (opening.info !== 'meta-bind') {
		return undefined;
	}

	// Only replace the body. The editor restores the opening fence's prefix on each line.
	const from = getBlockBodyStart(source, opening.end);
	const to = closing.start;
	const { prefix } = opening;
	const depth = prefix.split('>').length - 1;
	const declaration = source
		.slice(from, to)
		.split(/\r\n|\r|\n/)
		.map(line => stripQuotePrefix(line, depth))
		.join('\n')
		.trim();

	if (declaration.startsWith('INPUT[')) {
		return { from, to, declaration, placement: RenderChildType.BLOCK, prefix };
	}
	return undefined;
}

function isEscaped(line: string, index: number): boolean {
	let backslashes = 0;
	while (line[index - backslashes - 1] === '\\') {
		backslashes++;
	}
	return backslashes % 2 === 1;
}

function inlineFieldAtCursor(source: string, cursor: number): InputFieldTextRange | undefined {
	const lineStart = source.lastIndexOf('\n', cursor - 1) + 1;
	const lineEnd = source.indexOf('\n', cursor);
	const line = source.slice(lineStart, lineEnd === -1 ? undefined : lineEnd);
	const runs = Array.from(line.matchAll(/`+/g), match => ({
		start: match.index,
		length: match[0].length,
	}));

	for (let i = 0; i < runs.length; i++) {
		const opening = runs[i];
		// A backslash escapes only the first backtick in an opening run.
		const escaped = isEscaped(line, opening.start) ? 1 : 0;
		const width = opening.length - escaped;
		if (width === 0) {
			continue;
		}

		let closingIndex = i + 1;
		while (closingIndex < runs.length && runs[closingIndex].length !== width) {
			closingIndex++;
		}
		if (closingIndex === runs.length) {
			continue;
		}

		const closing = runs[closingIndex];
		const from = lineStart + opening.start + escaped;
		const to = lineStart + closing.start + width;
		const declaration = source.slice(from + width, to - width).trim();
		if (from <= cursor && cursor <= to && declaration.startsWith('INPUT[')) {
			return { from, to, declaration, placement: RenderChildType.INLINE, prefix: '' };
		}
		// Shorter or longer runs inside this span are literal backticks.
		i = closingIndex;
	}
	return undefined;
}

/** Find the editable field at the cursor, respecting Markdown code block boundaries. */
export function findInputFieldTextRange(source: string, cursor: number): InputFieldTextRange | undefined {
	let opening: Fence | undefined;
	for (const fence of codeFences(source)) {
		if (!opening) {
			if (fence.start > cursor) {
				break;
			}
			opening = fence;
			continue;
		}

		// A closing fence uses the same character at least as many times.
		if (fence.info || !fence.marker.startsWith(opening.marker)) {
			continue;
		}
		if (cursor <= fence.end) {
			return blockField(source, opening, fence);
		}
		opening = undefined;
	}

	// An unclosed block also prevents inline code from being interpreted as a field.
	return opening ? undefined : inlineFieldAtCursor(source, cursor);
}
