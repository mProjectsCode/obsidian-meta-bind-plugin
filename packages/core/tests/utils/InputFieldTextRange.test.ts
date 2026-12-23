import { describe, expect, test } from 'bun:test';
import { RenderChildType } from 'meta-bind-core/src/config/APIConfigs';
import { findInputFieldTextRange, getLineEnding } from 'meta-bind-core/src/utils/InputFieldTextRange';

describe('findInputFieldTextRange', () => {
	test('finds a field in a meta-bind block', () => {
		const source = 'before\n```meta-bind\nINPUT[text:name]\n```\nafter';
		const range = findInputFieldTextRange(source, source.indexOf('INPUT'));

		expect(range).toBeDefined();
		expect(range?.declaration).toBe('INPUT[text:name]');
		expect(range?.placement).toBe(RenderChildType.BLOCK);
		expect(range?.prefix).toBe('');
		expect(source.slice(range?.from, range?.to)).toBe('INPUT[text:name]\n');
	});

	test('finds a field in a callout and strips the quote prefix from the declaration', () => {
		const source = '> [!note]\n> ```meta-bind\n> INPUT[text:name]\n> ```';
		const range = findInputFieldTextRange(source, source.indexOf('INPUT'));

		expect(range).toBeDefined();
		expect(range?.declaration).toBe('INPUT[text:name]');
		expect(range?.placement).toBe(RenderChildType.BLOCK);
		expect(range?.prefix).toBe('> ');
		expect(source.slice(range?.from, range?.to)).toBe('> INPUT[text:name]\n');
	});

	test('strips nested callout prefixes from the declaration', () => {
		const source = '> > ```meta-bind\n> > INPUT[text:name]\n> > ```';
		const range = findInputFieldTextRange(source, source.indexOf('INPUT'));

		expect(range?.declaration).toBe('INPUT[text:name]');
		expect(range?.prefix).toBe('> > ');
	});

	test('matches longer tilde fences and strips only the complete quote prefix', () => {
		const source = ['> > ~~~meta-bind', '>> INPUT[text(', '> keep this prefix', '> > ):name]', '> > ~~~~'].join(
			'\n',
		);
		const range = findInputFieldTextRange(source, source.indexOf('name'));

		expect(range?.prefix).toBe('> > ');
		expect(range?.declaration).toBe('INPUT[text(\n> keep this prefix\n):name]');
	});

	test('ignores inline fields inside other code blocks even after a mismatched fence', () => {
		const source = ['~~~js', '```', '`INPUT[text:name]`', '~~~'].join('\n');

		expect(findInputFieldTextRange(source, source.indexOf('name'))).toBeUndefined();
	});

	test('does not include the carriage return in the declaration or range start for CRLF notes', () => {
		const source = 'before\r\n```meta-bind\r\nINPUT[text:name]\r\n```\r\nafter';
		const range = findInputFieldTextRange(source, source.indexOf('INPUT'));

		expect(range?.declaration).toBe('INPUT[text:name]');
		expect(range?.from).toBe(source.indexOf('INPUT'));
		expect(source.slice(range?.from, range?.to)).toBe('INPUT[text:name]\r\n');
	});

	test('finds an inline field at the cursor', () => {
		const source = 'text `INPUT[text:name]` more';
		const range = findInputFieldTextRange(source, source.indexOf('text:name'));

		expect(range?.declaration).toBe('INPUT[text:name]');
		expect(range?.placement).toBe(RenderChildType.INLINE);
		expect(source.slice(range?.from, range?.to)).toBe('`INPUT[text:name]`');
	});

	test('finds the inline field the cursor is in', () => {
		const source = '`INPUT[text:first]` and `INPUT[text:second]`';
		const range = findInputFieldTextRange(source, source.indexOf('second'));

		expect(range?.declaration).toBe('INPUT[text:second]');
	});

	test('distinguishes code spans with long delimiters from fenced blocks', () => {
		const source = '```INPUT[text:name]```\n`INPUT[number:count]`';

		expect(findInputFieldTextRange(source, source.indexOf('name'))?.declaration).toBe('INPUT[text:name]');
		expect(findInputFieldTextRange(source, source.indexOf('count'))?.declaration).toBe('INPUT[number:count]');
	});

	test('ignores escaped openings and closing runs of a different length', () => {
		const source = '\\`INPUT[text:escaped]\\` and `INPUT[text:unclosed]``';

		expect(findInputFieldTextRange(source, source.indexOf('escaped'))).toBeUndefined();
		expect(findInputFieldTextRange(source, source.indexOf('unclosed'))).toBeUndefined();
	});

	test('keeps an escaped backtick outside the editable span', () => {
		const source = 'before \\``INPUT[text:name]` after';
		const range = findInputFieldTextRange(source, source.indexOf('name'));

		expect(source.slice(range?.from, range?.to)).toBe('`INPUT[text:name]`');
	});

	test('ignores field syntax inside a longer inline code span', () => {
		const source = '``example `INPUT[text:name]` here``';

		expect(findInputFieldTextRange(source, source.indexOf('name'))).toBeUndefined();
	});

	test('returns undefined when the cursor is outside a field', () => {
		const source = 'before\n```meta-bind\nINPUT[text:name]\n```\nafter';

		expect(findInputFieldTextRange(source, 0)).toBeUndefined();
		expect(findInputFieldTextRange(source, source.length)).toBeUndefined();
		expect(findInputFieldTextRange('plain text `code span`', 5)).toBeUndefined();
	});

	test('ignores code blocks that are not meta-bind blocks', () => {
		const source = ['```', 'INPUT[text:name]', '```'].join('\n');

		expect(findInputFieldTextRange(source, source.indexOf('INPUT'))).toBeUndefined();
	});

	test('ignores unclosed meta-bind blocks', () => {
		const source = '```meta-bind\nINPUT[text:name]';

		expect(findInputFieldTextRange(source, source.indexOf('INPUT'))).toBeUndefined();
	});

	test('does not find a field in an earlier block when the cursor is after it', () => {
		const source = '```meta-bind\nINPUT[text:first]\n```\ntext';

		expect(findInputFieldTextRange(source, source.length)).toBeUndefined();
	});

	test('handles blocks with longer fences that contain shorter fences', () => {
		const source = '````meta-bind\nINPUT[text:name]\n```\n````';
		const range = findInputFieldTextRange(source, source.indexOf('INPUT'));

		expect(range?.declaration).toBe('INPUT[text:name]\n```');
	});
});

describe('getLineEnding', () => {
	test('detects LF and CRLF notes', () => {
		expect(getLineEnding('a\nb')).toBe('\n');
		expect(getLineEnding('a\r\nb')).toBe('\r\n');
	});
});
