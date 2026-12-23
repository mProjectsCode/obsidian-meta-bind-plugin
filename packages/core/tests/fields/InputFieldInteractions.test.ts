import { afterEach, expect, setSystemTime, spyOn, test } from 'bun:test';
import { RenderChildType } from 'meta-bind-core/src/config/APIConfigs';
import { InputFieldType } from 'meta-bind-core/src/config/FieldConfigs';
import { SuggesterOption } from 'meta-bind-core/src/fields/inputFields/fields/Suggester/SuggesterHelper';
import type { InputFieldMountable } from 'meta-bind-core/src/fields/inputFields/InputFieldMountable';
import type { IModal } from 'meta-bind-core/src/modals/IModal';
import {
	getBuilderFields,
	getSuggestedInputFields,
	propertyToBindTarget,
} from 'meta-bind-core/src/modals/modalContents/inputFieldBuilder/InputFieldBuilder';
import { setFirstWeekday } from 'meta-bind-core/src/utils/DatePickerUtils';
import { flushSync } from 'svelte';
import { TEST_FILE_PATH, TestMetaBind } from '../__mocks__/TestPlugin';

const mounted: InputFieldMountable[] = [];

afterEach(() => {
	for (const mountable of mounted.splice(0)) {
		mountable.unmount();
	}
	document.body.replaceChildren();
});

function mountField(mb: TestMetaBind, declaration: string, renderChildType = RenderChildType.BLOCK): HTMLElement {
	const host = document.createElement('div');
	document.body.append(host);
	const mountable = mb.api.createInputFieldMountable(TEST_FILE_PATH, {
		declaration,
		renderChildType,
	});
	mountable.mount(host);
	mounted.push(mountable);
	flushSync();
	return host;
}

function buttonWithText(element: ParentNode, text: string): HTMLButtonElement {
	const button = Array.from(element.querySelectorAll('button')).find(item => item.textContent?.trim() === text);
	if (!button) {
		throw new Error(`No button with text '${text}'`);
	}
	return button;
}

function metadata(mb: TestMetaBind, target: string) {
	return mb.bindTargetParser.fromStringAndValidate(target, TEST_FILE_PATH);
}

function mountModals(mb: TestMetaBind): HTMLElement {
	const host = document.createElement('div');
	document.body.append(host);
	spyOn(mb.internal, 'createModal').mockImplementation(content => {
		const container = document.createElement('div');
		const modal: IModal = {
			open: () => {
				host.append(container);
				content.mount(container);
			},
			close: () => {
				content.unmount();
				container.remove();
			},
		};
		content.setModal(modal);
		return modal;
	});
	spyOn(mb.internal, 'createFuzzySearch').mockImplementation(() => {
		let query = '';
		return {
			setSearch(value) {
				query = value.toLowerCase();
			},
			filterItems(items, getItemText) {
				return items.filter(item => getItemText(item).toLowerCase().includes(query));
			},
		};
	});
	return host;
}

test('selecting an image saves the vault path and displays the resolved image', () => {
	const mb = new TestMetaBind();
	const modal = mountModals(mb);
	const path = 'assets/cover.png';
	spyOn(mb.internal, 'getImageSuggesterOptions').mockReturnValue([new SuggesterOption(path, path)]);
	spyOn(mb.internal, 'imagePathToUri').mockImplementation(value => 'app://vault/' + value);
	const field = mountField(mb, 'INPUT[imageSuggester:cover]');
	buttonWithText(field, 'No image selected. Click to select.').click();
	flushSync();
	modal.querySelector<HTMLImageElement>('img')!.click();
	flushSync();

	expect(mb.api.getMetadata(metadata(mb, 'cover'))).toBe(path);
	expect(field.querySelector('img')?.getAttribute('src')).toBe('app://vault/assets/cover.png');
});

test('adding an image appends it to the existing gallery in display order', () => {
	const mb = new TestMetaBind();
	const modal = mountModals(mb);
	const gallery = metadata(mb, 'gallery');
	mb.api.setMetadata(gallery, ['first.png']);
	spyOn(mb.internal, 'getImageSuggesterOptions').mockReturnValue([new SuggesterOption('second.png', 'second.png')]);
	const field = mountField(mb, 'INPUT[imageListSuggester:gallery]');
	buttonWithText(field, 'Add new image').click();
	flushSync();
	modal.querySelector<HTMLImageElement>('img')!.click();
	flushSync();

	expect(mb.api.getMetadata(gallery)).toEqual(['first.png', 'second.png']);
	expect(Array.from(field.querySelectorAll('img'), image => image.alt)).toEqual(['first.png', 'second.png']);
});

test('list suggester applies several choices and preserves choices added while the picker was open', () => {
	const mb = new TestMetaBind();
	const modal = mountModals(mb);
	const bind = metadata(mb, 'people');
	spyOn(mb.internal, 'getSuggesterOptions').mockReturnValue([
		new SuggesterOption('Ada', 'Ada'),
		new SuggesterOption('Grace', 'Grace'),
	]);
	const field = mountField(mb, 'INPUT[listSuggester(allowOther):people]');
	buttonWithText(field, 'Select items').click();
	flushSync();
	const choices = modal.querySelectorAll<HTMLInputElement>('input[data-choice]');
	const search = modal.querySelector<HTMLInputElement>('input[type="search"]')!;
	search.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
	expect(document.activeElement).toBe(choices[0]);
	choices[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
	choices[1].click();
	search.value = 'Katherine';
	search.dispatchEvent(new Event('input', { bubbles: true }));
	flushSync();
	buttonWithText(modal, 'Add “Katherine”').click();
	flushSync();

	expect(mb.api.getMetadata(bind)).toBeUndefined();
	mb.api.setMetadata(bind, ['External']);
	buttonWithText(modal, 'Apply (3)').click();
	flushSync();
	expect(mb.api.getMetadata(bind)).toEqual(['External', 'Ada', 'Grace', 'Katherine']);
	expect(Array.from(field.querySelectorAll('[data-value]'), item => item.getAttribute('data-value'))).toEqual([
		'External',
		'Ada',
		'Grace',
		'Katherine',
	]);
});

test('select uses an independent native radio group and multi-select uses checkboxes', () => {
	const mb = new TestMetaBind();
	const select = mountField(mb, 'INPUT[select(options(Ada, Grace)):person]');
	const another = mountField(mb, 'INPUT[select(options(Ada, Grace)):another]');
	const multiSelect = mountField(mb, 'INPUT[multiSelect(options(Ada, Grace)):people]');
	const radios = select.querySelectorAll<HTMLInputElement>('input[type="radio"]');
	const checks = multiSelect.querySelectorAll<HTMLInputElement>('input[type="checkbox"]');

	expect(radios[0].name).toBe(radios[1].name);
	expect(radios[0].name).not.toBe(another.querySelector<HTMLInputElement>('input')?.name);
	radios[0].click();
	radios[1].click();
	checks[0].click();
	checks[1].click();
	flushSync();

	expect(mb.api.getMetadata(metadata(mb, 'person'))).toBe('Grace');
	expect(mb.api.getMetadata(metadata(mb, 'people'))).toEqual(['Ada', 'Grace']);
	buttonWithText(select, 'Clear selection').click();
	expect(mb.api.getMetadata(metadata(mb, 'person'))).toBeNull();
});

test('list suggester changes individual items and confirms destructive clearing', () => {
	const mb = new TestMetaBind();
	const modal = mountModals(mb);
	const bind = metadata(mb, 'people');
	mb.api.setMetadata(bind, ['Ada', 'Grace']);
	spyOn(mb.internal, 'getSuggesterOptions').mockReturnValue([new SuggesterOption('Katherine', 'Katherine')]);
	const field = mountField(mb, 'INPUT[listSuggester:people]');
	field.querySelector<HTMLButtonElement>('[aria-label="Change item"]')!.click();
	flushSync();
	buttonWithText(modal, 'Katherine').click();
	flushSync();

	expect(mb.api.getMetadata(bind)).toEqual(['Katherine', 'Grace']);
	field.querySelector<HTMLButtonElement>('[aria-label="Remove item"]')!.click();
	flushSync();
	expect(mb.api.getMetadata(bind)).toEqual(['Grace']);
	const clear = buttonWithText(field, 'Clear list');
	expect(clear.classList.contains('mod-destructive')).toBe(true);
	clear.click();
	flushSync();
	expect(mb.api.getMetadata(bind)).toEqual(['Grace']);
	buttonWithText(modal, 'Cancel').click();
	expect(mb.api.getMetadata(bind)).toEqual(['Grace']);

	clear.click();
	flushSync();
	const confirm = buttonWithText(modal, 'Clear list');
	expect(confirm.classList.contains('mod-destructive')).toBe(true);
	confirm.click();
	expect(mb.api.getMetadata(bind)).toEqual([]);
});

test('inline list suggester stages changes in one editor', () => {
	const mb = new TestMetaBind();
	const modals = mountModals(mb);
	const bind = metadata(mb, 'people');
	mb.api.setMetadata(bind, ['Ada', 'Grace']);
	spyOn(mb.internal, 'getSuggesterOptions').mockReturnValue([new SuggesterOption('Sally', 'Sally')]);
	const contextMenu = spyOn(mb.internal, 'createContextMenu').mockReturnValue({
		setItems: () => {},
		show: () => {},
		showAtElement: () => {},
		showWithEvent: () => {},
	});
	const field = mountField(mb, 'INPUT[inlineListSuggester(allowOther):people]');
	expect(field.querySelectorAll('button')).toHaveLength(1);
	field.querySelector('[role="listitem"]')!.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true }));
	expect(contextMenu.mock.calls[0][0].map(action => action.name)).toContain('Change item');
	const edit = field.querySelector<HTMLButtonElement>('button[aria-label="Edit list"]')!;
	edit.click();
	flushSync();
	const editor = modals.firstElementChild!;
	const moveLater = editor.querySelector<HTMLButtonElement>('[aria-label="Move item later"]')!;
	moveLater.click();
	flushSync();

	editor.querySelector<HTMLButtonElement>('[aria-label="Change item"]')!.click();
	flushSync();
	const picker = modals.lastElementChild!;
	const search = picker.querySelector<HTMLInputElement>('input[type="search"]')!;
	search.value = 'Katherine';
	search.dispatchEvent(new Event('input', { bubbles: true }));
	flushSync();
	buttonWithText(picker, 'Use “Katherine”').click();
	flushSync();

	buttonWithText(editor, 'Select items').click();
	flushSync();
	const addPicker = modals.lastElementChild!;
	addPicker.querySelector<HTMLInputElement>('input[data-choice]')!.click();
	flushSync();
	buttonWithText(addPicker, 'Apply (1)').click();
	flushSync();
	expect(mb.api.getMetadata(bind)).toEqual(['Ada', 'Grace']);
	buttonWithText(editor, 'Save changes').click();
	flushSync();
	expect(mb.api.getMetadata(bind)).toEqual(['Katherine', 'Ada', 'Sally']);

	edit.click();
	flushSync();
	const reopened = modals.firstElementChild!;
	buttonWithText(reopened, 'Clear list').click();
	flushSync();
	buttonWithText(modals.lastElementChild!, 'Clear list').click();
	flushSync();
	expect(mb.api.getMetadata(bind)).toEqual(['Katherine', 'Ada', 'Sally']);
	buttonWithText(reopened, 'Cancel').click();
	expect(mb.api.getMetadata(bind)).toEqual(['Katherine', 'Ada', 'Sally']);
});

test('a plain list shares the action layout and keeps multiline entry and editing', () => {
	const mb = new TestMetaBind();
	const modals = mountModals(mb);
	const bind = metadata(mb, 'items');
	mb.api.setMetadata(bind, ['First']);
	const field = mountField(mb, 'INPUT[list(multiLine, limit(30), placeholder(Notes)):items]');
	const input = field.querySelector('textarea')!;
	const actions = field.querySelector('.mb-list-actions')!;
	expect(input.placeholder).toBe('Notes');
	expect(input.maxLength).toBe(30);
	expect(buttonWithText(actions, 'Clear list').classList.contains('mod-destructive')).toBe(true);
	expect(buttonWithText(actions, 'Add item').disabled).toBe(true);

	input.value = 'Second\nline';
	input.dispatchEvent(new Event('input', { bubbles: true }));
	flushSync();
	expect(field.querySelector('.mb-content-limit-indicator')?.textContent).toBe('11/30');
	buttonWithText(actions, 'Add item').click();
	flushSync();
	expect(mb.api.getMetadata(bind)).toEqual(['First', 'Second\nline']);

	field.querySelector<HTMLButtonElement>('[aria-label="Edit item"]')!.click();
	flushSync();
	const edit = modals.querySelector('textarea')!;
	expect(edit.value).toBe('First');
	edit.value = 'Revised\nnotes';
	edit.dispatchEvent(new Event('input', { bubbles: true }));
	buttonWithText(modals, 'OK').click();
	expect(mb.api.getMetadata(bind)).toEqual(['Revised\nnotes', 'Second\nline']);
});

test('inline plain list stages free-text changes in the shared editor', () => {
	const mb = new TestMetaBind();
	const modals = mountModals(mb);
	const bind = metadata(mb, 'items');
	mb.api.setMetadata(bind, ['First']);
	const field = mountField(mb, 'INPUT[inlineList(placeholder(Notes)):items]', RenderChildType.INLINE);
	expect(field.querySelectorAll('button')).toHaveLength(1);
	field.querySelector<HTMLButtonElement>('[aria-label="Edit list"]')!.click();
	flushSync();
	const editor = modals.firstElementChild!;
	const input = editor.querySelector<HTMLInputElement>('input[aria-label="New item"]')!;
	expect(input.placeholder).toBe('Notes');

	input.value = 'Second';
	input.dispatchEvent(new Event('input', { bubbles: true }));
	input.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true }));
	flushSync();
	expect(mb.api.getMetadata(bind)).toEqual(['First']);
	buttonWithText(editor, 'Save changes').click();
	flushSync();
	expect(mb.api.getMetadata(bind)).toEqual(['First', 'Second']);
	expect(field.querySelectorAll('[role="listitem"]')).toHaveLength(2);
});

test('dependent choices follow the linked note and preserve the saved selection', () => {
	const mb = new TestMetaBind();
	const project = metadata(mb, 'project');
	const milestone = metadata(mb, 'milestone');
	mb.api.setMetadata(project, '[[Alpha.md]]');
	mb.api.setMetadata(milestone, 'Draft');
	mb.api.setMetadata(metadata(mb, 'Alpha.md#milestones'), ['Draft', 'Review']);
	mb.api.setMetadata(metadata(mb, 'Beta.md#milestones'), ['Launch']);
	const field = mountField(
		mb,
		`INPUT[inlineSelect(optionSource('property target:milestones of:project')):milestone]`,
	);

	expect(Array.from(field.querySelectorAll('option')).map(option => option.textContent)).toEqual(['Draft', 'Review']);
	mb.api.setMetadata(project, '[[Beta.md]]');
	flushSync();
	expect(Array.from(field.querySelectorAll('option')).map(option => option.textContent)).toEqual(['Draft', 'Launch']);
	expect(field.querySelector('[role="status"]')?.textContent).toContain('outside the available choices');
	expect(mb.api.getMetadata(milestone)).toBe('Draft');

	mb.api.setMetadata(metadata(mb, 'Beta.md#milestones'), ['Ship']);
	flushSync();
	expect(field.querySelector('option:last-child')?.textContent).toBe('Ship');
});

test('an indexed select edits one list item and a scalar select protects the whole list', () => {
	const mb = new TestMetaBind();
	const bind = metadata(mb, 'cssclasses');
	mb.api.setMetadata(bind, ['wide', 'Monday', 'highlight']);
	const plain = mountField(mb, 'INPUT[inlineSelect(options(Monday, Tuesday)):cssclasses]');
	const indexed = mountField(mb, 'INPUT[inlineSelect(options(Monday, Tuesday)):cssclasses[1]]');
	const select = indexed.querySelector('select')!;
	expect(plain.querySelector<HTMLElement>('.mb-input-wrapper')?.inert).toBe(true);
	expect(plain.textContent).toContain('This property is a list');
	expect(select.selectedOptions[0].textContent).toBe('Monday');

	select.value = '1';
	select.dispatchEvent(new Event('change', { bubbles: true }));
	flushSync();
	expect(mb.api.getMetadata(bind)).toEqual(['wide', 'Tuesday', 'highlight']);
	const clear = indexed.querySelector<HTMLButtonElement>('[aria-label="Clear selection"]')!;
	expect(clear.title).toBe('Clear selection');
	clear.click();
	flushSync();
	expect(mb.api.getMetadata(bind)).toEqual(['wide', null, 'highlight']);
});

test('a plain field displays its default without writing it or showing an indicator', () => {
	const mb = new TestMetaBind();
	const bind = metadata(mb, 'pages');
	const field = mountField(mb, 'INPUT[number(defaultValue(10), appearance(plain)):pages]');
	const input = field.querySelector('input')!;
	expect(input.closest('.mb-input-plain')).toBe(field);
	expect(input.value).toBe('10');
	expect(field.querySelector<HTMLElement>('.mb-input-status')?.hidden).toBe(true);
	expect(mb.api.getMetadata(bind)).toBeUndefined();

	input.focus();
	expect(document.activeElement).toBe(input);
	input.value = '24';
	input.dispatchEvent(new Event('input', { bubbles: true }));
	flushSync();
	expect(field.querySelector('input')).toBe(input);
	expect(field.querySelector<HTMLElement>('.mb-input-status')?.hidden).toBe(true);
	expect(mb.api.getMetadata(bind)).toBe(24);
});

test.each([
	[InputFieldType.DATE, 'input[type="date"]'],
	[InputFieldType.DATE_PICKER, '.mb-date-picker-input'],
	[InputFieldType.TIME, 'input[type="time"]'],
	[InputFieldType.DATE_TIME, 'input[type="datetime-local"]'],
	[InputFieldType.SUGGESTER, '.mb-suggest-input'],
])('%s applies plain appearance to its existing control', (fieldType, selector) => {
	const mb = new TestMetaBind();
	const plain = mountField(mb, `INPUT[${fieldType}(appearance(plain)):value]`);
	const normal = mountField(mb, `INPUT[${fieldType}:value]`);

	expect(plain.querySelector(selector)?.closest('.mb-input-plain')).toBe(plain);
	expect(normal.querySelector(selector)?.closest('.mb-input-plain')).toBeNull();
});

test('the plain preference updates implicit appearances without remounting controls', () => {
	const mb = new TestMetaBind();
	const inline = mountField(mb, 'INPUT[text:name]', RenderChildType.INLINE);
	const input = inline.querySelector('input')!;
	const explicitDefault = mountField(mb, 'INPUT[text(appearance(default)):name]', RenderChildType.INLINE);
	const explicitPlain = mountField(mb, 'INPUT[text(appearance(plain)):name]', RenderChildType.INLINE);
	const unsupported = mountField(mb, 'INPUT[toggle:active]');
	expect(inline.classList.contains('mb-input-plain')).toBe(false);

	input.focus();
	mb.updateSettings(settings => {
		settings.preferPlainInputFields = true;
	});

	const block = mountField(mb, 'INPUT[textArea:description]');
	expect(block.classList.contains('mb-input-plain')).toBe(true);
	expect(inline.classList.contains('mb-input-plain')).toBe(true);
	expect(document.activeElement).toBe(input);
	expect(explicitDefault.classList.contains('mb-input-plain')).toBe(false);
	expect(explicitPlain.classList.contains('mb-input-plain')).toBe(true);
	expect(unsupported.classList.contains('mb-input-plain')).toBe(false);

	mb.updateSettings(settings => {
		settings.preferPlainInputFields = false;
	});
	expect(block.classList.contains('mb-input-plain')).toBe(false);
	expect(inline.classList.contains('mb-input-plain')).toBe(false);
	expect(explicitPlain.classList.contains('mb-input-plain')).toBe(true);
});

test('the builder preserves compound declarations and can bind an existing property with quoted characters', () => {
	const mb = new TestMetaBind();
	expect(
		getBuilderFields(
			`INPUT[inlineSelect(options('warm' => 'Warm, bright', cool), appearance(plain)):Config#["colors"][0]]`,
		),
	).toEqual({
		type: InputFieldType.INLINE_SELECT,
		arguments: "options('warm' => 'Warm, bright', cool), appearance(plain)",
		target: 'Config#["colors"][0]',
	});
	const property = 'A "quoted" \\ property';
	expect(metadata(mb, propertyToBindTarget(property)).storageProp.toStringArray()).toEqual([property]);
});

test('the property-first builder suggests a list field and previews edits without writing the note', () => {
	const mb = new TestMetaBind();
	const modal = mountModals(mb);
	const bind = metadata(mb, 'people');
	mb.api.setMetadata(bind, ['Ada']);
	const submitted = spyOn({ submit(_declaration: string, _placement: RenderChildType) {} }, 'submit');
	mb.internal.openInputFieldBuilderModal({ filePath: TEST_FILE_PATH, properties: ['people'], onSubmit: submitted });
	flushSync();
	const selects = modal.querySelectorAll('select');
	selects[0].value = 'people';
	selects[0].dispatchEvent(new Event('change', { bubbles: true }));
	flushSync();
	expect(selects[1].value).toBe('inlineList');
	expect(modal.textContent).toContain('Writes a list to people');
	expect(modal.textContent).toContain('["Ada"]');
	buttonWithText(modal, 'Insert field').click();
	flushSync();
	expect(submitted).toHaveBeenCalledWith('INPUT[inlineList:people]', RenderChildType.INLINE);
	expect(mb.api.getMetadata(bind)).toEqual(['Ada']);
});

test('editing an indexed field previews the item while leaving the note untouched', () => {
	const mb = new TestMetaBind();
	const modal = mountModals(mb);
	const bind = metadata(mb, 'cssclasses');
	mb.api.setMetadata(bind, ['wide', 'Monday']);
	mb.internal.openInputFieldBuilderModal({
		filePath: TEST_FILE_PATH,
		properties: ['cssclasses'],
		declaration: 'INPUT[inlineSelect(options(Monday, Tuesday), appearance(plain)):cssclasses[1]]',
		placement: RenderChildType.INLINE,
		onSubmit: () => {},
	});
	flushSync();
	const select = modal.querySelector<HTMLSelectElement>('select[aria-label="Select an option"]')!;
	expect(select.selectedOptions[0].textContent).toBe('Monday');
	select.value = '1';
	select.dispatchEvent(new Event('change', { bubbles: true }));
	flushSync();
	expect(modal.textContent).toContain('"Tuesday"');
	expect(modal.textContent).toContain('cssclasses[1]');
	expect(mb.api.getMetadata(bind)).toEqual(['wide', 'Monday']);
	buttonWithText(modal, 'Cancel').click();
});

test('the choice picker counts only changed choices and disables apply without changes', () => {
	const mb = new TestMetaBind();
	const modal = mountModals(mb);
	const bind = metadata(mb, 'people');
	mb.api.setMetadata(bind, ['Ada', 'Grace']);
	spyOn(mb.internal, 'getSuggesterOptions').mockReturnValue([
		new SuggesterOption('Ada', 'Ada'),
		new SuggesterOption('Grace', 'Grace'),
		new SuggesterOption('Sally', 'Sally'),
	]);
	const field = mountField(mb, 'INPUT[listSuggester:people]');
	buttonWithText(field, 'Select items').click();
	flushSync();

	const choices = modal.querySelectorAll<HTMLInputElement>('input[data-choice]');
	expect(buttonWithText(modal, 'Apply (0)').disabled).toBe(true);

	choices[2].click();
	flushSync();
	expect(buttonWithText(modal, 'Apply (1)').disabled).toBe(false);

	choices[0].click();
	flushSync();
	expect(buttonWithText(modal, 'Apply (2)').disabled).toBe(false);

	choices[2].click();
	choices[0].click();
	flushSync();
	expect(buttonWithText(modal, 'Apply (0)').disabled).toBe(true);

	buttonWithText(modal, 'Cancel').click();
	flushSync();
	expect(mb.api.getMetadata(bind)).toEqual(['Ada', 'Grace']);
});

test('slider exposes its value as the native fill ratio', () => {
	const mb = new TestMetaBind();
	const bind = metadata(mb, 'amount');
	mb.api.setMetadata(bind, 25);
	const field = mountField(mb, 'INPUT[slider(minValue(0), maxValue(50), stepSize(5)):amount]');
	const input = field.querySelector<HTMLInputElement>('input[type="range"]')!;

	expect(input.classList.contains('slider')).toBe(true);
	expect(input.style.getPropertyValue('--slider-fill-ratio')).toBe('0.5');

	input.value = '50';
	input.dispatchEvent(new Event('input', { bubbles: true }));
	flushSync();
	expect(input.style.getPropertyValue('--slider-fill-ratio')).toBe('1');
	expect(mb.api.getMetadata(bind)).toBe(50);

	input.value = '0';
	input.dispatchEvent(new Event('input', { bubbles: true }));
	flushSync();
	expect(input.style.getPropertyValue('--slider-fill-ratio')).toBe('0');
	expect(mb.api.getMetadata(bind)).toBe(0);
});

test('slider fill ratio handles a negative minimum', () => {
	const mb = new TestMetaBind();
	const bind = metadata(mb, 'temperature');
	mb.api.setMetadata(bind, -10);
	const field = mountField(mb, 'INPUT[slider(minValue(-20), maxValue(20)):temperature]');
	const input = field.querySelector<HTMLInputElement>('input[type="range"]')!;

	expect(input.style.getPropertyValue('--slider-fill-ratio')).toBe('0.25');
});

test('the builder warns when a list field replaces a single value', () => {
	const mb = new TestMetaBind();
	const modal = mountModals(mb);
	const bind = metadata(mb, 'title');
	mb.api.setMetadata(bind, 'Hello');
	const submitted = spyOn({ submit(_declaration: string, _placement: RenderChildType) {} }, 'submit');
	mb.internal.openInputFieldBuilderModal({ filePath: TEST_FILE_PATH, properties: ['title'], onSubmit: submitted });
	flushSync();

	const selects = modal.querySelectorAll<HTMLSelectElement>('select');
	selects[0].value = 'title';
	selects[0].dispatchEvent(new Event('change', { bubbles: true }));
	flushSync();
	expect(selects[1].value).toBe(InputFieldType.TEXT);
	const preview = modal.querySelector('.mb-input-builder-preview')!;
	expect(preview.classList.contains('mb-input-inline')).toBe(true);

	selects[1].value = InputFieldType.LIST;
	selects[1].dispatchEvent(new Event('change', { bubbles: true }));
	flushSync();
	expect(modal.textContent).toContain('holds a single value');
	expect(preview.classList.contains('mb-input-inline')).toBe(false);
	expect(preview.classList.contains('mb-input-block')).toBe(true);

	const insert = buttonWithText(modal, 'Insert field');
	expect(insert.disabled).toBe(false);
	insert.click();
	flushSync();
	expect(submitted).toHaveBeenCalledWith('INPUT[list:title]', RenderChildType.BLOCK);
	expect(mb.api.getMetadata(bind)).toBe('Hello');
});

test('structured values cannot be replaced by the builder or by a mounted input', () => {
	const mb = new TestMetaBind();
	const modal = mountModals(mb);
	const bind = metadata(mb, 'items');
	const items = ['First', { id: 42 }];
	mb.api.setMetadata(bind, items);
	expect(getSuggestedInputFields(items)).toEqual([]);
	mb.internal.openInputFieldBuilderModal({
		filePath: TEST_FILE_PATH,
		properties: ['items'],
		declaration: 'INPUT[inlineList:items]',
		onSubmit: () => {},
	});
	flushSync();
	expect(buttonWithText(modal, 'Save field').disabled).toBe(true);
	expect(modal.textContent).toContain('structured data');
	buttonWithText(modal, 'Cancel').click();

	const field = mountField(mb, 'INPUT[list:items]');
	const wrapper = field.querySelector<HTMLElement>('.mb-input-wrapper')!;
	const input = field.querySelector('input')!;
	for (const value of [items, [['nested']], { id: 42 }]) {
		mb.api.setMetadata(bind, value);
		flushSync();
		expect(wrapper.inert).toBe(true);
		input.value = 'Extra';
		input.dispatchEvent(new Event('input', { bubbles: true }));
		input.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true }));
		flushSync();
		expect(mb.api.getMetadata(bind)).toEqual(value);
	}
	mb.api.setMetadata(bind, ['First']);
	flushSync();
	expect(wrapper.inert).toBe(false);
	expect(field.querySelector('[role="status"]')?.textContent).toBe('');
});

test('a staged list edit detects newly added object entries even when the visible entries are unchanged', () => {
	const mb = new TestMetaBind();
	const modal = mountModals(mb);
	const bind = metadata(mb, 'items');
	mb.api.setMetadata(bind, ['First']);
	const field = mountField(mb, 'INPUT[inlineList:items]');
	field.querySelector<HTMLButtonElement>('[aria-label="Edit list"]')!.click();
	flushSync();
	modal.querySelector<HTMLButtonElement>('[aria-label="Remove item"]')!.click();
	flushSync();
	mb.api.setMetadata(bind, ['First', { id: 42 }]);
	flushSync();
	buttonWithText(modal, 'Save changes').click();
	flushSync();
	expect(modal.textContent).toContain('list changed');
	expect(mb.api.getMetadata(bind)).toEqual(['First', { id: 42 }]);
	buttonWithText(modal, 'Cancel').click();
});

test('deleted property choices disappear independently and recover on external updates and writes', () => {
	const mb = new TestMetaBind();
	const project = metadata(mb, 'project');
	const target = metadata(mb, 'Alpha.md#topics');
	const choice = metadata(mb, 'choice');
	mb.api.setMetadata(project, '[[Alpha.md]]');
	mb.api.setMetadata(target, ['Draft', 'Review']);
	mb.api.setMetadata(choice, 'Draft');
	mb.api.setMetadata(metadata(mb, 'other'), ['Other']);
	const field = mountField(
		mb,
		"INPUT[inlineSelect(option(Always), optionSource('property target:topics of:project'), optionSource('property target:other')):choice]",
	);
	const options = () => Array.from(field.querySelectorAll('option'), option => option.textContent);
	expect(options()).toEqual(['Always', 'Draft', 'Review', 'Other']);
	mb.metadataManager.onStoragePathDeleted(target.storagePath);
	flushSync();
	expect(options()).toEqual(['Draft', 'Always', 'Other']);
	expect(field.querySelector('[role="status"]')?.textContent).toContain('outside');
	expect(mb.api.getMetadata(choice)).toBe('Draft');
	const source = mb.metadataManager.getSource(target.storageType)!;
	mb.metadataManager.onExternalUpdate(source, target.storagePath, { topics: ['Draft', 'Publish'] });
	flushSync();
	expect(options()).toEqual(['Always', 'Draft', 'Publish', 'Other']);
	expect(field.querySelector('[role="status"]')?.textContent).toBe('');

	mb.metadataManager.onStoragePathDeleted(target.storagePath);
	mb.api.setMetadata(target, ['Ship']);
	flushSync();
	expect(options()).toEqual(['Draft', 'Always', 'Ship', 'Other']);
	mb.metadataManager.onStoragePathDeleted(target.storagePath);
	mb.api.setMetadata(metadata(mb, 'Beta.md#topics'), ['New']);
	mb.api.setMetadata(project, '[[Beta.md]]');
	mb.api.setMetadata(target, ['Stale']);
	flushSync();
	expect(options()).toEqual(['Draft', 'Always', 'New', 'Other']);
});

test('unmount releases a pending subscription to a deleted note', () => {
	const mb = new TestMetaBind();
	const target = metadata(mb, 'Alpha.md#topics');
	mb.api.setMetadata(target, ['Draft']);
	mountField(mb, "INPUT[select(optionSource('property target:Alpha.md#topics')):choice]");
	mb.metadataManager.onStoragePathDeleted(target.storagePath);
	mounted.pop()!.unmount();
	mb.api.setMetadata(target, ['Restored']);
	const source = mb.metadataManager.getSource(target.storageType)!;
	expect(source.getCacheItemForStoragePath(target.storagePath)?.subscriptions).toHaveLength(0);
});

test('the builder suggests native date controls only for compatible values', () => {
	expect(getSuggestedInputFields('2024-02-29')[0]).toBe(InputFieldType.DATE);
	expect(getSuggestedInputFields('2026-12-05T09:00')[0]).toBe(InputFieldType.DATE_TIME);
	for (const value of ['2026-02-29', '2026-12-05 plans', '2026-12-05T09:00Z', '2026-12-05T09:00+02:00']) {
		expect(getSuggestedInputFields(value)[0]).toBe(InputFieldType.TEXT);
	}
});

function openCalendar(mb: TestMetaBind, date: string) {
	const modal = mountModals(mb);
	const due = metadata(mb, 'due');
	mb.api.setMetadata(due, date);
	const field = mountField(mb, 'INPUT[datePicker:due]');
	const trigger = field.querySelector<HTMLElement>('[role="button"]')!;
	trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
	flushSync();
	const days = () => Array.from(modal.querySelectorAll<HTMLElement>('.mb-calendar-content-cell'));
	return { due, field, trigger, modal, days };
}

test('date navigation crosses the year boundary without committing until a leap day is chosen', () => {
	const mb = new TestMetaBind();
	mb.settings.preferredDateFormat = 'DD/MM/YYYY';
	const { due, field, modal, days } = openCalendar(mb, '31/12/2023');
	expect(modal.querySelector('.mb-calendar-selected')?.textContent).toBe('31');
	for (const label of ['Next', 'Prev', 'Next', 'Next']) {
		buttonWithText(modal, label).click();
		flushSync();
	}
	expect(mb.api.getMetadata(due)).toBe('31/12/2023');
	expect(days()).toHaveLength(29);
	days()[28]!.click();
	flushSync();
	expect(mb.api.getMetadata(due)).toBe('29/02/2024');
	expect(field.textContent).toContain('29/02/2024');
	expect(modal.querySelector('.mb-calendar')).toBeNull();
});

test.each(['Enter', ' '])('calendar days accept the %j key after a year edit', key => {
	const mb = new TestMetaBind();
	const { due, modal, days } = openCalendar(mb, '2024-02-29');
	const year = modal.querySelector<HTMLInputElement>('input[type=number]')!;
	year.value = '2025';
	year.dispatchEvent(new Event('input', { bubbles: true }));
	flushSync();
	expect(days()).toHaveLength(28);
	days()[27]!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
	flushSync();
	expect(mb.api.getMetadata(due)).toBe('2025-02-28');
});

test('a cleared date can be set to today from the reopened picker', () => {
	setSystemTime(new Date(2026, 8, 7, 12));
	try {
		const mb = new TestMetaBind();
		const { due, trigger, modal } = openCalendar(mb, '2024-01-01');
		buttonWithText(modal, 'Set no Date').click();
		flushSync();
		expect(mb.api.getMetadata(due)).toBeNull();
		expect(trigger.textContent).toContain('none');
		trigger.click();
		flushSync();
		expect(modal.querySelector('.mb-calendar-selected')).toBeNull();
		buttonWithText(modal, 'Set to Now').click();
		flushSync();
		expect(mb.api.getMetadata(due)).toBe('2026-09-07');
	} finally {
		setSystemTime();
	}
});

test('a Sunday-first calendar aligns the first day and skips blank cells during keyboard navigation', () => {
	const mb = new TestMetaBind();
	setFirstWeekday('Sunday');
	try {
		const { modal } = openCalendar(mb, '2024-02-01');
		expect(modal.querySelector('.mb-calendar-header-cell')?.textContent).toBe('Su');
		const cells = Array.from(modal.querySelectorAll<HTMLElement>('.mb-calendar-content [role="button"]'));
		expect(cells[4]?.textContent).toBe('1');
		expect(cells.filter(cell => cell.tabIndex === 0)).toHaveLength(29);
		buttonWithText(modal, 'Set no Date').click();
		flushSync();
	} finally {
		setFirstWeekday(mb.settings.firstWeekday);
	}
});
