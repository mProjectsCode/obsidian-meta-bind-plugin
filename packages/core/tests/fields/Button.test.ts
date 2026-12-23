import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test';
import {
	type ButtonAction,
	ButtonActionType,
	ButtonClickContext,
	ButtonClickType,
	type ButtonConfig,
	ButtonStyleType,
} from 'meta-bind-core/src/config/ButtonConfig';
import { RenderChildType } from 'meta-bind-core/src/config/APIConfigs';
import { ButtonField } from 'meta-bind-core/src/fields/button/ButtonField';
import { MetaBindJsError, MetaBindParsingError } from 'meta-bind-core/src/utils/errors/MetaBindErrors';
import ButtonComponent from 'meta-bind-core/src/utils/components/ButtonComponent.svelte';
import { mount, unmount } from 'svelte';
import { TestMetaBind } from '../__mocks__/TestPlugin';

let testPlugin: TestMetaBind;
const testFilePath = 'test/file.md';
const defaultClick = new ButtonClickContext(ButtonClickType.LEFT, false, false, false);

async function simplifiedRunAction(action: ButtonAction): Promise<void> {
	await testPlugin.buttonActionRunner.runAction(
		undefined,
		action,
		testFilePath,
		{
			position: undefined,
			isInline: false,
			isInGroup: false,
		},
		defaultClick,
	);
}

const buttonActionTests: Record<ButtonActionType, () => void> = {
	[ButtonActionType.COMMAND]: () => {
		test('runs the configured Obsidian command', async () => {
			const execute = spyOn(testPlugin.internal, 'executeCommandById');
			await simplifiedRunAction({ type: ButtonActionType.COMMAND, command: 'editor:toggle-bold' });
			expect(execute).toHaveBeenCalledWith('editor:toggle-bold');
		});
	},
	[ButtonActionType.JS]: () => {
		test('rejects scripts before execution when JavaScript is disabled', async () => {
			testPlugin.settings.enableJs = false;
			const run = spyOn(testPlugin.internal, 'jsEngineRunFile');
			await expect(simplifiedRunAction({ type: ButtonActionType.JS, file: 'script.js' })).rejects.toThrow(
				MetaBindJsError,
			);
			expect(run).not.toHaveBeenCalled();
		});

		test('passes arguments and the calling note to the script', async () => {
			const run = spyOn(testPlugin.internal, 'jsEngineRunFile');
			await simplifiedRunAction({ type: ButtonActionType.JS, file: 'script.js', args: { amount: 3 } });
			expect(run).toHaveBeenCalledWith(
				'script.js',
				testFilePath,
				expect.objectContaining({ args: { amount: 3 } }),
			);
		});
	},
	[ButtonActionType.OPEN]: () => {
		test('opens the target of an aliased link in a new tab', async () => {
			const open = spyOn(testPlugin.file, 'open');
			await simplifiedRunAction({
				type: ButtonActionType.OPEN,
				link: '[[test/otherFile.md|Other]]',
				newTab: true,
			});
			expect(open).toHaveBeenCalledWith('test/otherFile.md', testFilePath, true);
		});
	},
	[ButtonActionType.INPUT]: () => {
		test('leaves the focused button alone when no editor is active', async () => {
			const button = document.createElement('button');
			button.textContent = 'Insert';
			document.body.append(button);
			try {
				button.focus();
				await simplifiedRunAction({ type: ButtonActionType.INPUT, str: 'text' });
				expect(button.textContent).toBe('Insert');
			} finally {
				button.remove();
			}
		});

		test('replaces only the selection and notifies the editor', async () => {
			const input = document.createElement('input');
			document.body.append(input);
			try {
				input.value = 'hello world!';
				input.focus();
				input.setSelectionRange(6, 11);
				const edits: string[] = [];
				input.addEventListener('input', () => edits.push(input.value));
				await simplifiedRunAction({ type: ButtonActionType.INPUT, str: 'Ada' });
				expect(edits).toEqual(['hello Ada!']);
			} finally {
				input.remove();
			}
		});

		test('ignores a focused control without a text selection', async () => {
			const input = document.createElement('input');
			input.type = 'number';
			input.value = '12';
			document.body.append(input);
			try {
				input.focus();
				await simplifiedRunAction({ type: ButtonActionType.INPUT, str: '3' });
				expect(input.value).toBe('12');
			} finally {
				input.remove();
			}
		});
	},
	[ButtonActionType.SLEEP]: () => {
		test('keeps the action pending across an event loop turn', async () => {
			const nextTurn = Bun.sleep(0);
			let finished = false;
			const action = simplifiedRunAction({ type: ButtonActionType.SLEEP, ms: 10 }).then(() => {
				finished = true;
			});
			await nextTurn;
			expect(finished).toBeFalse();
			await action;
		});
	},
	[ButtonActionType.TEMPLATER_CREATE_NOTE]: () => {
		test('creates the templated note in the requested folder', async () => {
			await simplifiedRunAction({
				type: ButtonActionType.TEMPLATER_CREATE_NOTE,
				templateFile: 'template/file.md',
				folderPath: 'notes',
				fileName: 'today',
				openNote: false,
			});
			expect(await testPlugin.file.exists('notes/today.md')).toBeTrue();
		});
	},
	[ButtonActionType.UPDATE_METADATA]: () => {
		test('updates metadata', async () => {
			await simplifiedRunAction({
				type: ButtonActionType.UPDATE_METADATA,
				bindTarget: 'testProp',
				evaluate: false,
				value: 'testValue',
			});

			expect(testPlugin.getCacheMetadata(testFilePath)?.['testProp']).toBe('testValue');
		});

		test('evaluates metadata updates through js engine custom execution', async () => {
			testPlugin.api.setMetadata(testPlugin.api.parseBindTarget('testProp', testFilePath), 2);
			testPlugin.api.setMetadata(testPlugin.api.parseBindTarget('otherProp', testFilePath), 40);

			testPlugin.internal.jsEngineExecuteCustom = async (code, globals, expression) => {
				expect(code).toBe('x + getMetadata("otherProp")');
				expect(expression).toBe(true);
				expect(globals.x).toBe(2);

				const getMetadata = globals.getMetadata as (bindTarget: string) => unknown;
				return (globals.x as number) + (getMetadata('otherProp') as number);
			};

			await simplifiedRunAction({
				type: ButtonActionType.UPDATE_METADATA,
				bindTarget: 'testProp',
				evaluate: true,
				value: 'x + getMetadata("otherProp")',
			});

			expect(testPlugin.getCacheMetadata(testFilePath)?.['testProp']).toBe(42);
		});
	},
	[ButtonActionType.CREATE_NOTE]: () => {
		test('creates the note', async () => {
			await simplifiedRunAction({
				type: ButtonActionType.CREATE_NOTE,
				folderPath: 'test',
				fileName: 'otherFile',
				openNote: false,
			});

			expect(await testPlugin.file.exists('test/otherFile.md')).toBe(true);
		});
	},
	[ButtonActionType.REPLACE_IN_NOTE]: () => {
		test('replaces single line in note', async () => {
			await testPlugin.file.write('test/file.md', 'line1\nline2\nline3\n');

			await simplifiedRunAction({
				type: ButtonActionType.REPLACE_IN_NOTE,
				fromLine: 2,
				toLine: 2,
				replacement: 'newLine2',
			});

			expect(await testPlugin.file.read('test/file.md')).toBe('line1\nnewLine2\nline3\n');
		});

		test('replaces multiple lines in note', async () => {
			await testPlugin.file.write('test/file.md', 'line1\nline2\nline3\n');

			await simplifiedRunAction({
				type: ButtonActionType.REPLACE_IN_NOTE,
				fromLine: 2,
				toLine: 3,
				replacement: 'newLine2\nnewLine3',
			});

			expect(await testPlugin.file.read('test/file.md')).toBe('line1\nnewLine2\nnewLine3\n');
		});

		describe('replaces with line number expressions', () => {
			test('file relative 1', async () => {
				await testPlugin.file.write('test/file.md', 'line1\nline2\nline3\n');

				await simplifiedRunAction({
					type: ButtonActionType.REPLACE_IN_NOTE,
					fromLine: 'fileStart',
					toLine: 'fileEnd',
					replacement: 'newLine1\nnewLine2\nnewLine3',
				});

				expect(await testPlugin.file.read('test/file.md')).toBe('newLine1\nnewLine2\nnewLine3');
			});

			test('file relative 2', async () => {
				await testPlugin.file.write('test/file.md', 'line1\nline2\nline3');

				await simplifiedRunAction({
					type: ButtonActionType.REPLACE_IN_NOTE,
					fromLine: 'fileStart',
					toLine: 'fileEnd',
					replacement: 'newLine1\nnewLine2\nnewLine3',
				});

				expect(await testPlugin.file.read('test/file.md')).toBe('newLine1\nnewLine2\nnewLine3');
			});

			test('file relative 3', async () => {
				await testPlugin.file.write('test/file.md', 'line1\nline2\nline3\n');

				await simplifiedRunAction({
					type: ButtonActionType.REPLACE_IN_NOTE,
					fromLine: 'fileStart + 1',
					toLine: 'fileEnd - 1',
					replacement: 'newLine2\nnewLine3',
				});

				expect(await testPlugin.file.read('test/file.md')).toBe('line1\nnewLine2\nnewLine3\n');
			});

			test('frontmatter relative 1', async () => {
				await testPlugin.file.write('test/file.md', 'line1\nline2\nline3\n');

				await simplifiedRunAction({
					type: ButtonActionType.REPLACE_IN_NOTE,
					fromLine: 'frontmatterStart',
					toLine: 'frontmatterEnd',
					replacement: 'newLine2\nnewLine3',
				});

				expect(await testPlugin.file.read('test/file.md')).toBe('newLine2\nnewLine3\nline2\nline3\n');
			});

			test('frontmatter relative 2', async () => {
				await testPlugin.file.write('test/file.md', '---\n---\nline1\nline2\nline3\n');

				await simplifiedRunAction({
					type: ButtonActionType.REPLACE_IN_NOTE,
					fromLine: 'frontmatterStart',
					toLine: 'frontmatterEnd',
					replacement: 'newLine2\nnewLine3',
				});

				expect(await testPlugin.file.read('test/file.md')).toBe('newLine2\nnewLine3\nline1\nline2\nline3\n');
			});

			test('frontmatter relative 3', async () => {
				await testPlugin.file.write('test/file.md', '---\nfoo: bar\n---\nline1\nline2\nline3\n');

				await simplifiedRunAction({
					type: ButtonActionType.REPLACE_IN_NOTE,
					fromLine: 'frontmatterStart',
					toLine: 'frontmatterEnd',
					replacement: 'newLine2\nnewLine3',
				});

				expect(await testPlugin.file.read('test/file.md')).toBe('newLine2\nnewLine3\nline1\nline2\nline3\n');
			});

			test('content relative 1', async () => {
				await testPlugin.file.write('test/file.md', 'line1\nline2\nline3\n');

				await simplifiedRunAction({
					type: ButtonActionType.REPLACE_IN_NOTE,
					fromLine: 'contentStart',
					toLine: 'contentEnd',
					replacement: 'newLine2\nnewLine3',
				});

				expect(await testPlugin.file.read('test/file.md')).toBe('newLine2\nnewLine3');
			});

			test('content relative 2', async () => {
				await testPlugin.file.write('test/file.md', '---\nfoo: bar\n---\nline1\nline2\nline3\n');

				await simplifiedRunAction({
					type: ButtonActionType.REPLACE_IN_NOTE,
					fromLine: 'contentStart',
					toLine: 'contentEnd',
					replacement: 'newLine2\nnewLine3',
				});

				expect(await testPlugin.file.read('test/file.md')).toBe('---\nfoo: bar\n---\nnewLine2\nnewLine3');
			});

			test('self relative', async () => {
				await testPlugin.file.write('test/file.md', 'line1\nbutton\nline3\n');

				await testPlugin.buttonActionRunner.runAction(
					undefined,
					{
						type: ButtonActionType.REPLACE_IN_NOTE,
						fromLine: 'selfStart',
						toLine: 'selfEnd',
						replacement: 'no button',
					},
					testFilePath,
					{
						position: {
							// these line numbers start at 0
							lineStart: 1,
							lineEnd: 1,
						},
						isInline: false,
						isInGroup: false,
					},
					defaultClick,
				);

				expect(await testPlugin.file.read('test/file.md')).toBe('line1\nno button\nline3\n');
			});
		});
	},
	[ButtonActionType.REGEXP_REPLACE_IN_NOTE]: () => {
		test('replaces in note', async () => {
			await testPlugin.file.write('test/file.md', 'line1\nline2\nline3\n');

			await simplifiedRunAction({
				type: ButtonActionType.REGEXP_REPLACE_IN_NOTE,
				regexp: 'line\\d',
				replacement: 'newLine',
			});

			expect(await testPlugin.file.read('test/file.md')).toBe('newLine\nnewLine\nnewLine\n');
		});
	},
	[ButtonActionType.REPLACE_SELF]: () => {
		test('replaces self', async () => {
			await testPlugin.file.write('test/file.md', 'line1\nbutton\nline3\n');

			await testPlugin.buttonActionRunner.runAction(
				undefined,
				{
					type: ButtonActionType.REPLACE_SELF,
					replacement: 'no button',
				},
				testFilePath,
				{
					position: {
						// these line numbers start at 0
						lineStart: 1,
						lineEnd: 1,
					},
					isInline: false,
					isInGroup: false,
				},
				defaultClick,
			);

			expect(await testPlugin.file.read('test/file.md')).toBe('line1\nno button\nline3\n');
		});

		test('replaces multiline self', async () => {
			await testPlugin.file.write('test/file.md', 'line1\nbutton\n\nalso button\nline3\n');

			await testPlugin.buttonActionRunner.runAction(
				undefined,
				{
					type: ButtonActionType.REPLACE_SELF,
					replacement: 'no button',
				},
				testFilePath,
				{
					position: {
						// these line numbers start at 0
						lineStart: 1,
						lineEnd: 3,
					},
					isInline: false,
					isInGroup: false,
				},
				defaultClick,
			);

			expect(await testPlugin.file.read('test/file.md')).toBe('line1\nno button\nline3\n');
		});
	},
	[ButtonActionType.INSERT_INTO_NOTE]: () => {
		test('inserts into note', async () => {
			await testPlugin.file.write('test/file.md', 'line1\nline2\nline3\n');

			await simplifiedRunAction({
				type: ButtonActionType.INSERT_INTO_NOTE,
				line: 2,
				value: 'newLine2',
			});

			expect(await testPlugin.file.read('test/file.md')).toBe('line1\nnewLine2\nline2\nline3\n');
		});
	},
	[ButtonActionType.INLINE_JS]: () => {
		test('runs inline code in the calling note', async () => {
			const run = spyOn(testPlugin.internal, 'jsEngineRunCode');
			await simplifiedRunAction({ type: ButtonActionType.INLINE_JS, code: 'return 42' });
			expect(run).toHaveBeenCalledWith('return 42', testFilePath, expect.anything());
		});
	},
	[ButtonActionType.RUN_TEMPLATER_FILE]: () => {
		test('reports a missing template before evaluating it', async () => {
			spyOn(testPlugin.file, 'getPathByName').mockReturnValue(undefined);
			const evaluate = spyOn(testPlugin.internal, 'evaluateTemplaterTemplate');
			await expect(
				simplifiedRunAction({
					type: ButtonActionType.RUN_TEMPLATER_FILE,
					templateFile: 'missing.md',
				}),
			).rejects.toThrow(MetaBindParsingError);
			expect(evaluate).not.toHaveBeenCalled();
		});

		test('resolves a template link and evaluates it against the calling note', async () => {
			const evaluate = spyOn(testPlugin.internal, 'evaluateTemplaterTemplate');
			await simplifiedRunAction({
				type: ButtonActionType.RUN_TEMPLATER_FILE,
				templateFile: '[[templates/daily.md]]',
			});
			expect(evaluate).toHaveBeenCalledWith('templates/daily.md', testFilePath);
		});
	},
};

describe('Button', () => {
	describe('Button Actions', () => {
		beforeEach(() => {
			testPlugin = new TestMetaBind();
		});

		for (const [action, testFn] of Object.entries(buttonActionTests)) {
			describe(action, () => {
				testFn();
			});
		}
	});

	describe('Button Templates', () => {
		beforeEach(() => {
			testPlugin = new TestMetaBind();
		});

		test('normalizes raw template configs before storing them', async () => {
			const rawTemplate = {
				label: 'Raw Update',
				style: 'default',
				id: 'raw-update',
				actions: [
					{
						type: ButtonActionType.UPDATE_METADATA,
						bindTarget: 'testProp',
						evaluate: true,
						value: 1,
					},
				],
			} as unknown as ButtonConfig;

			const errors = testPlugin.buttonManager.setButtonTemplates([rawTemplate]);

			expect(errors.hasErrors()).toBe(false);

			const template = testPlugin.buttonManager.getButton(testFilePath, 'raw-update');
			const action = template?.actions?.[0];

			expect(action).toMatchObject({ value: '1' });

			testPlugin.internal.jsEngineExecuteCustom = async (code): Promise<unknown> => {
				expect(code).toBe('1');
				return 7;
			};

			await testPlugin.buttonActionRunner.runButtonActions(
				template!,
				testFilePath,
				{
					position: undefined,
					isInline: false,
					isInGroup: false,
				},
				defaultClick,
			);

			expect(testPlugin.getCacheMetadata(testFilePath)?.testProp).toBe(7);
		});
	});

	describe('Button Manager', () => {
		beforeEach(() => {
			testPlugin = new TestMetaBind();
		});

		test('keeps retained buttons available after their block button unloads', () => {
			const button: ButtonConfig = {
				id: 'shared-button',
				label: 'Shared',
				style: ButtonStyleType.DEFAULT,
				actions: [],
			};

			testPlugin.buttonManager.addButton(testFilePath, button);
			const releaseButton = testPlugin.buttonManager.retainButton(testFilePath, 'shared-button');

			testPlugin.buttonManager.removeButton(testFilePath, 'shared-button');

			expect(testPlugin.buttonManager.getButton(testFilePath, 'shared-button')).toBe(button);

			releaseButton();

			expect(testPlugin.buttonManager.getButton(testFilePath, 'shared-button')).toBeUndefined();
		});

		test('preserves retained references when a retained button remounts', () => {
			const button: ButtonConfig = {
				id: 'shared-button',
				label: 'Shared',
				style: ButtonStyleType.DEFAULT,
				actions: [],
			};
			const remountedButton: ButtonConfig = {
				id: 'shared-button',
				label: 'Shared Remounted',
				style: ButtonStyleType.PRIMARY,
				actions: [],
			};

			testPlugin.buttonManager.addButton(testFilePath, button);
			const releaseButton = testPlugin.buttonManager.retainButton(testFilePath, 'shared-button');
			testPlugin.buttonManager.removeButton(testFilePath, 'shared-button');

			testPlugin.buttonManager.addButton(testFilePath, remountedButton);
			testPlugin.buttonManager.removeButton(testFilePath, 'shared-button');

			expect(testPlugin.buttonManager.getButton(testFilePath, 'shared-button')).toBe(remountedButton);

			releaseButton();

			expect(testPlugin.buttonManager.getButton(testFilePath, 'shared-button')).toBeUndefined();
		});

		test('does not release manager buttons when grouped block button fields unmount', () => {
			const container = document.createElement('div');
			document.body.appendChild(container);
			const button: ButtonConfig = {
				id: 'grouped-button',
				label: 'Grouped',
				style: ButtonStyleType.DEFAULT,
				actions: [],
			};
			const groupedButtonField = new ButtonField(
				testPlugin,
				button,
				testFilePath,
				RenderChildType.BLOCK,
				undefined,
				true,
				false,
			);

			testPlugin.buttonManager.addButton(testFilePath, button);
			groupedButtonField.mount(container);
			groupedButtonField.unmount();

			expect(testPlugin.buttonManager.getButton(testFilePath, 'grouped-button')).toBe(button);

			testPlugin.buttonManager.removeButton(testFilePath, 'grouped-button');
			document.body.removeChild(container);
		});
	});

	describe('ButtonClickContext', () => {
		test('returns true for MIDDLE click', () => {
			const ctx = new ButtonClickContext(ButtonClickType.MIDDLE, false, false, false);
			expect(ctx.openInNewTab()).toBe(true);
		});

		test('returns false for LEFT click without ctrlKey', () => {
			const ctx = new ButtonClickContext(ButtonClickType.LEFT, false, false, false);
			expect(ctx.openInNewTab()).toBe(false);
		});

		test('returns true for LEFT click with ctrlKey', () => {
			const ctx = new ButtonClickContext(ButtonClickType.LEFT, false, true, false);
			expect(ctx.openInNewTab()).toBe(true);
		});
	});

	describe('ButtonField auxclick', () => {
		let container: HTMLDivElement;
		let buttonField: ButtonField;

		beforeEach(() => {
			testPlugin = new TestMetaBind();
			container = document.createElement('div');
			document.body.appendChild(container);

			buttonField = new ButtonField(
				testPlugin,
				{ label: 'Test', style: ButtonStyleType.DEFAULT },
				testFilePath,
				RenderChildType.BLOCK,
				undefined,
				false,
				false,
			);
			buttonField.mount(container);
		});

		afterEach(() => {
			buttonField?.unmount();
			if (container.parentNode) {
				document.body.removeChild(container);
			}
		});

		test('dispatches MIDDLE click type on auxclick', async () => {
			const spy = spyOn(testPlugin.buttonActionRunner, 'runButtonActions').mockResolvedValue(undefined);

			const buttonEl = container.querySelector('button');
			expect(buttonEl).not.toBeNull();

			buttonEl!.dispatchEvent(new MouseEvent('auxclick', { bubbles: true }));

			await new Promise(resolve => setTimeout(resolve, 0));

			expect(spy).toHaveBeenCalledTimes(1);
			const clickContext = spy.mock.calls[0][3];
			expect(clickContext.type).toBe(ButtonClickType.MIDDLE);
		});
	});

	describe('ButtonComponent', () => {
		let container: HTMLDivElement;
		let consoleWarnSpy: ReturnType<typeof spyOn> | undefined;

		beforeEach(() => {
			testPlugin = new TestMetaBind();
			container = document.createElement('div');
			document.body.appendChild(container);
		});

		afterEach(() => {
			consoleWarnSpy?.mockRestore();
			if (container.parentNode) {
				document.body.removeChild(container);
			}
		});

		test('shows a notice when onclick throws', async () => {
			const showNoticeSpy = spyOn(testPlugin.internal, 'showNotice');
			consoleWarnSpy = spyOn(console, 'warn').mockImplementation(() => {});

			const component = mount(ButtonComponent, {
				target: container,
				props: {
					mb: testPlugin,
					label: 'Test',
					onclick: async () => {
						throw new Error('intentional test error');
					},
				},
			});

			const buttonEl = container.querySelector('button');
			expect(buttonEl).not.toBeNull();

			buttonEl!.dispatchEvent(new MouseEvent('click', { bubbles: true }));

			await new Promise(resolve => setTimeout(resolve, 0));

			expect(showNoticeSpy).toHaveBeenCalledTimes(1);
			expect(showNoticeSpy).toHaveBeenCalledWith(
				'meta-bind | Error while running button action. Check the console for details.',
			);
			expect(consoleWarnSpy).toHaveBeenCalledTimes(1);

			unmount(component);
		});
	});
});
