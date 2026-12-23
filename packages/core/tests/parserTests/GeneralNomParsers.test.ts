import { describe, expect, test } from 'bun:test';
import { P_DoubleQuotedString, P_SingleQuotedString } from 'meta-bind-core/src/parsers/nomParsers/GeneralNomParsers';

describe('quoted strings', () => {
	test('unescapes escaped double quotes in double quoted strings', () => {
		const result = P_DoubleQuotedString.thenEof().tryParse('"say \\"hello\\""');

		expect(result.success).toBe(true);
		expect(result.success && result.value).toBe('say "hello"');
	});

	test('unescapes escaped single quotes in single quoted strings', () => {
		const result = P_SingleQuotedString.thenEof().tryParse("'It\\'s fine'");

		expect(result.success).toBe(true);
		expect(result.success && result.value).toBe("It's fine");
	});

	test('unescapes escaped backslashes', () => {
		const result = P_DoubleQuotedString.thenEof().tryParse('"C:\\\\Users"');

		expect(result.success).toBe(true);
		expect(result.success && result.value).toBe('C:\\Users');
	});

	test('keeps the other quote character untouched', () => {
		const result = P_DoubleQuotedString.thenEof().tryParse('"It\'s fine"');

		expect(result.success).toBe(true);
		expect(result.success && result.value).toBe("It's fine");
	});

	test('preserves escapes that are not quotes or backslashes', () => {
		const result = P_SingleQuotedString.thenEof().tryParse("'line\\nbreak'");

		expect(result.success).toBe(true);
		expect(result.success && result.value).toBe('line\\nbreak');
	});
});
