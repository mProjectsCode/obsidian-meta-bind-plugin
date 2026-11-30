import { describe, expect, test } from 'bun:test';
import { InputFieldArgumentType } from 'meta-bind-core/src/config/FieldConfigs';
import { MB_TokenClass } from 'meta-bind-core/src/parsers/syntaxHighlighting/HLPUtils';
import { TestMetaBind } from '../__mocks__/TestPlugin';

const mb = new TestMetaBind();
const TEST_FILE = 'test.md';

describe('should not error or warn cases', () => {
	describe('no templates, no local scope', () => {
		test('INPUT[text]', () => {
			const input = 'INPUT[text]';
			const res = mb.inputFieldParser.fromStringAndValidate(input, TEST_FILE, undefined);

			expect(mb.syntaxHighlighting.highlightInputFieldDeclaration(input, false).parsingError).toBeUndefined();

			expect(res.errorCollection.hasWarnings()).toBe(false);
			expect(res.errorCollection.hasErrors()).toBe(false);
		});

		test('INPUT[select(option(a), option(b, c), showcase)]', () => {
			const input = 'INPUT[select(option(a), option(b, c), showcase)]';
			const res = mb.inputFieldParser.fromStringAndValidate(input, TEST_FILE, undefined);

			expect(mb.syntaxHighlighting.highlightInputFieldDeclaration(input, false).parsingError).toBeUndefined();

			expect(res.errorCollection.hasWarnings()).toBe(false);
			expect(res.errorCollection.hasErrors()).toBe(false);
		});

		test('INPUT[select(optionSource(...))]', () => {
			const input = `INPUT[select(optionSource('file from:"Folder/Foo Bar" ext:md'))]`;
			const res = mb.inputFieldParser.fromStringAndValidate(input, TEST_FILE, undefined);

			expect(mb.syntaxHighlighting.highlightInputFieldDeclaration(input, false).parsingError).toBeUndefined();

			expect(res.errorCollection.hasWarnings()).toBe(false);
			expect(res.errorCollection.hasErrors()).toBe(false);
		});

		test('INPUT[text:text]', () => {
			const input = 'INPUT[text:text]';
			const res = mb.inputFieldParser.fromStringAndValidate(input, TEST_FILE, undefined);

			expect(mb.syntaxHighlighting.highlightInputFieldDeclaration(input, false).parsingError).toBeUndefined();

			expect(res.errorCollection.hasWarnings()).toBe(false);
			expect(res.errorCollection.hasErrors()).toBe(false);
		});

		test('INPUT[text:["test"]]', () => {
			const input = 'INPUT[text:["test"]]';
			const res = mb.inputFieldParser.fromStringAndValidate(input, TEST_FILE, undefined);

			expect(mb.syntaxHighlighting.highlightInputFieldDeclaration(input, false).parsingError).toBeUndefined();

			expect(res.errorCollection.hasWarnings()).toBe(false);
			expect(res.errorCollection.hasErrors()).toBe(false);
		});

		test('INPUT[text:[0]]', () => {
			const input = 'INPUT[text:[0]]';
			const res = mb.inputFieldParser.fromStringAndValidate(input, TEST_FILE, undefined);

			expect(mb.syntaxHighlighting.highlightInputFieldDeclaration(input, false).parsingError).toBeUndefined();

			expect(res.errorCollection.hasWarnings()).toBe(false);
			expect(res.errorCollection.hasErrors()).toBe(false);
		});

		test('INPUT[text:file#text]', () => {
			const input = 'INPUT[text:file#text]';
			const res = mb.inputFieldParser.fromStringAndValidate(input, TEST_FILE, undefined);

			expect(mb.syntaxHighlighting.highlightInputFieldDeclaration(input, false).parsingError).toBeUndefined();

			expect(res.errorCollection.hasWarnings()).toBe(false);
			expect(res.errorCollection.hasErrors()).toBe(false);
		});

		test('INPUT[text:path/to/file#text]', () => {
			const input = 'INPUT[text:path/to/file#text]';
			const res = mb.inputFieldParser.fromStringAndValidate(input, TEST_FILE, undefined);

			expect(mb.syntaxHighlighting.highlightInputFieldDeclaration(input, false).parsingError).toBeUndefined();

			expect(res.errorCollection.hasWarnings()).toBe(false);
			expect(res.errorCollection.hasErrors()).toBe(false);
		});

		test('INPUT[text:path/to/other file#text]', () => {
			const input = 'INPUT[text:path/to/other file#text]';
			const res = mb.inputFieldParser.fromStringAndValidate(input, TEST_FILE, undefined);

			expect(mb.syntaxHighlighting.highlightInputFieldDeclaration(input, false).parsingError).toBeUndefined();

			expect(res.errorCollection.hasWarnings()).toBe(false);
			expect(res.errorCollection.hasErrors()).toBe(false);
		});
	});
});

describe('options argument', () => {
	test('expands values and labels in declaration order', () => {
		const input = `INPUT[inlineSelect(
			option(todo, To do),
			options(
				1 => 'In progress, blocked',
				'next => later, maybe' => 'Don\\'t wait (yet)',
				false=>Disabled,
				null => None,
				done
			),
			options(archived)
		):status]`;
		const res = mb.inputFieldParser.fromStringAndValidate(input, TEST_FILE, undefined);
		const highlighting = mb.syntaxHighlighting.highlightInputFieldDeclaration(input, false);

		expect(res.errorCollection.hasWarnings()).toBe(false);
		expect(res.errorCollection.hasErrors()).toBe(false);
		expect(
			res.argumentContainer.getAll(InputFieldArgumentType.OPTION).map(({ value, name }) => [value, name]),
		).toEqual([
			['todo', 'To do'],
			[1, 'In progress, blocked'],
			['next => later, maybe', "Don't wait (yet)"],
			[false, 'Disabled'],
			[null, 'None'],
			['done', 'done'],
			['archived', 'archived'],
		]);
		expect(highlighting.parsingError).toBeUndefined();
		const arrows = highlighting
			.getHighlights()
			.filter(
				({ range, tokenClass }) =>
					tokenClass === MB_TokenClass.CONTROL && input.slice(range.from, range.to) === '=>',
			);
		expect(arrows).toHaveLength(4);
	});

	test.each(['options', 'options()', 'options(todo => )', 'options( => To do)', 'options(todo,, done)'])(
		'rejects malformed %s',
		argument => {
			const input = `INPUT[select(${argument})]`;

			expect(mb.inputFieldParser.fromString(input).errorCollection.hasErrors()).toBe(true);
			expect(mb.syntaxHighlighting.highlightInputFieldDeclaration(input, false).parsingError).toBeDefined();
		},
	);
});

// describe('should warn on deprecation', () => {
//
// });

describe('should warn on invalid argument', () => {
	test('INPUT[text(invalidArgument)]', () => {
		const input = 'INPUT[text(invalidArgument)]';
		const res = mb.inputFieldParser.fromStringAndValidate(input, TEST_FILE, undefined);

		// syntax highlighting should still work
		expect(mb.syntaxHighlighting.highlightInputFieldDeclaration(input, false).parsingError).toBeUndefined();

		expect(res.errorCollection.hasWarnings()).toBe(true);
		expect(res.errorCollection.hasErrors()).toBe(false);
	});
});

describe('should error on invalid input field type', () => {
	test('INPUT[invalidType]', () => {
		const input = 'INPUT[invalidType]';
		const res = mb.inputFieldParser.fromStringAndValidate(input, TEST_FILE, undefined);

		// syntax highlighting should still work
		expect(mb.syntaxHighlighting.highlightInputFieldDeclaration(input, false).parsingError).toBeUndefined();

		expect(res.errorCollection.hasWarnings()).toBe(false);
		expect(res.errorCollection.hasErrors()).toBe(true);
	});
});

describe('template validation', () => {
	test('provides options from a template and its overrides', () => {
		const templateMB = new TestMetaBind();
		const templates = [{ name: 'status', declaration: 'INPUT[inlineSelect(options(todo => To do, done))]' }];
		expect(templateMB.inputFieldParser.parseTemplates(templates).hasErrors()).toBe(false);

		const input = 'INPUT[status][(options(blocked => Blocked)):status]';
		const res = templateMB.inputFieldParser.fromStringAndValidate(input, TEST_FILE, undefined);

		expect(res.errorCollection.hasErrors()).toBe(false);
		expect(res.argumentContainer.getAll(InputFieldArgumentType.OPTION).map(({ value }) => value)).toEqual([
			'blocked',
			'todo',
			'done',
		]);
	});

	test('validates without replacing active templates', () => {
		mb.inputFieldParser.parseTemplates([{ name: 'active', declaration: 'INPUT[text]' }]);

		expect(mb.inputFieldParser.validateTemplate({ name: 'invalid', declaration: 'INPUT[' }).hasErrors()).toBe(true);
		expect(mb.inputFieldParser.getTemplate('active')).toBeDefined();
	});
});
