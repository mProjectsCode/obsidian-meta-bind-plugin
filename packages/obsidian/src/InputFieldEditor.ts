import { RenderChildType } from 'meta-bind-core/src/config/APIConfigs';
import { findInputFieldTextRange, getLineEnding } from 'meta-bind-core/src/utils/InputFieldTextRange';
import type { ObsMetaBind } from 'meta-bind-obsidian/src/ObsMB';
import type { Editor, TFile } from 'obsidian';
import { Notice } from 'obsidian';

export function hasInputFieldAtCursor(editor: Editor): boolean {
	return findInputFieldTextRange(editor.getValue(), editor.posToOffset(editor.getCursor())) !== undefined;
}

export function openInputFieldEditor(mb: ObsMetaBind, editor: Editor, file: TFile): void {
	const source = editor.getValue();
	const field = findInputFieldTextRange(source, editor.posToOffset(editor.getCursor()));
	const from = field ? editor.offsetToPos(field.from) : editor.getCursor('from');
	const to = field ? editor.offsetToPos(field.to) : editor.getCursor('to');
	const frontmatter = mb.app.metadataCache.getFileCache(file)?.frontmatter;
	const properties = Object.keys(frontmatter ?? {})
		.filter(property => property !== 'position')
		.sort((a, b) => a.localeCompare(b));

	mb.internal.openInputFieldBuilderModal({
		filePath: file.path,
		properties,
		declaration: field?.declaration,
		placement: field?.placement,
		onSubmit: (declaration, placement) => {
			if (mb.app.workspace.getActiveFile() !== file || editor.getValue() !== source) {
				new Notice('The note changed while the input field builder was open.');
				return false;
			}

			if (field?.declaration === declaration) {
				return true;
			}
			if (placement === RenderChildType.INLINE) {
				const runs = Array.from(declaration.matchAll(/`+/g), match => match[0].length);
				const delimiter = '`'.repeat(Math.max(0, ...runs) + 1);
				editor.replaceRange(delimiter + declaration + delimiter, from, to);
			} else if (field) {
				const lineEnding = getLineEnding(source);
				const body = declaration
					.split('\n')
					.map(line => field.prefix + line)
					.join(lineEnding);
				editor.replaceRange(body + lineEnding, from, to);
			} else {
				const lineEnding = getLineEnding(source);
				editor.replaceRange(
					lineEnding + '```meta-bind' + lineEnding + declaration + lineEnding + '```' + lineEnding,
					from,
					to,
				);
			}
			editor.focus();
			return true;
		},
	});
}
