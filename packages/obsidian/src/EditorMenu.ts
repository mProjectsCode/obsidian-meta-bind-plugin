import {
	createInputFieldInsertExamples,
	createViewFieldInsertExamples,
} from 'meta-bind-core/src/utils/InputFieldExamples';
import { hasInputFieldAtCursor, openInputFieldEditor } from 'meta-bind-obsidian/src/InputFieldEditor';
import type { ObsMetaBind } from 'meta-bind-obsidian/src/ObsMB';
import type { Editor, Menu, TFile } from 'obsidian';
import { stringifyYaml } from 'obsidian';

export function createEditorMenu(menu: Menu, editor: Editor, mb: ObsMetaBind, file: TFile | null): void {
	const inputFieldExamples = createInputFieldInsertExamples(mb);
	const viewFieldExamples = createViewFieldInsertExamples(mb);

	menu.addItem(mbItem => {
		mbItem.setTitle('Meta Bind');
		mbItem.setIcon('blocks');

		const mbSubmenu = mbItem.setSubmenu();

		if (file) {
			mbSubmenu.addItem(item => {
				item.setTitle(hasInputFieldAtCursor(editor) ? 'Edit input field…' : 'Insert input field…');
				item.onClick(() => openInputFieldEditor(mb, editor, file));
			});
		}

		mbSubmenu.addItem(ipfItem => {
			ipfItem.setTitle('Input field');

			const ipfSubmenu = ipfItem.setSubmenu();

			for (const [type, declaration] of inputFieldExamples) {
				ipfSubmenu.addItem(item => {
					item.setTitle(type);
					item.onClick(() => insetAtCursor(editor, declaration));
				});
			}
		});

		mbSubmenu.addItem(vfItem => {
			vfItem.setTitle('View field');

			const vfSubmenu = vfItem.setSubmenu();

			for (const [type, declaration] of viewFieldExamples) {
				vfSubmenu.addItem(item => {
					item.setTitle(type);
					item.onClick(() => insetAtCursor(editor, declaration));
				});
			}
		});

		mbSubmenu.addItem(inlineButtonItem => {
			inlineButtonItem.setTitle('Inline button');
			inlineButtonItem.onClick(() => {
				insetAtCursor(editor, '`BUTTON[example-id]`');
			});
		});

		mbSubmenu.addItem(buttonItem => {
			buttonItem.setTitle('Button');
			buttonItem.onClick(() => {
				mb.internal.openButtonBuilderModal({
					onOkay: (config): void => {
						insetAtCursor(editor, `\`\`\`meta-bind-button\n${stringifyYaml(config)}\n\`\`\``);
					},
					submitText: 'Insert',
				});
			});
		});
	});
}

function insetAtCursor(editor: Editor, text: string): void {
	editor.replaceSelection(text);
}
