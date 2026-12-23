import { afterEach, beforeEach, expect, spyOn, test } from 'bun:test';
import { RenderChildType } from 'meta-bind-core/src/config/APIConfigs';
import type { FieldMountable } from 'meta-bind-core/src/fields/FieldMountable';
import { flushSync } from 'svelte';
import { TEST_FILE_PATH, TestMetaBind } from '../__mocks__/TestPlugin';

let mb: TestMetaBind;
let host: HTMLElement;
let field: FieldMountable;

beforeEach(() => {
	mb = new TestMetaBind();

	host = document.createElement('div');
	document.body.append(host);
});

afterEach(() => {
	if (field?.isMounted()) {
		field.unmount();
	}

	host.remove();
});

function target(key: string) {
	return mb.api.parseBindTarget(key, TEST_FILE_PATH);
}

async function mountView(declaration: string) {
	field = mb.api.createViewFieldMountable(TEST_FILE_PATH, {
		declaration,
		renderChildType: RenderChildType.INLINE,
	});

	field.mount(host);
	await Bun.sleep(0);
}

test('a hidden text view writes its interpolated value without displaying it', async () => {
	mb.api.setMetadata(target('count'), 0);
	mb.api.setMetadata(target('title'), 'Notes');

	await mountView('VIEW[{title}: {count}][text(hidden):summary]');

	expect(mb.api.getMetadata(target('summary'))).toBe('Notes: 0');
	expect(host.textContent).not.toContain('Notes');

	mb.api.setMetadata(target('count'), 2);
	await Bun.sleep(0);

	expect(mb.api.getMetadata(target('summary'))).toBe('Notes: 2');
});

test('link views update the alias independently and clear removed links', async () => {
	mb.api.setMetadata(target('page'), '[[Guide#Setup]]');
	mb.api.setMetadata(target('label'), 'Start');

	await mountView('VIEW[{page}|{label}][link]');

	expect(host.querySelector('a')?.getAttribute('href')).toBe('Guide#Setup');
	expect(host.querySelector('a')?.textContent).toBe('Start');

	mb.api.setMetadata(target('label'), 'Read');
	await Bun.sleep(0);

	expect(host.querySelector('a')?.textContent).toBe('Read');

	mb.api.setMetadata(target('page'), null);
	await Bun.sleep(0);

	expect(host.querySelector('a')).toBeNull();
});

test('image views resolve vault images, preserve remote URLs and follow list item edits', async () => {
	spyOn(mb.internal, 'imagePathToUri').mockImplementation(path => 'app://vault/' + path);

	mb.api.setMetadata(target('images'), ['[[cover.png]]', 'https://example.org/a.png']);

	await mountView('VIEW[{images}][image]');

	const imageSources = () => Array.from(host.querySelectorAll('img'), img => img.getAttribute('src'));

	expect(imageSources()).toEqual(['app://vault/cover.png', 'https://example.org/a.png']);

	mb.api.setMetadata(target('images[0]'), '[[new.png]]');
	await Bun.sleep(0);

	expect(imageSources()).toEqual(['app://vault/new.png', 'https://example.org/a.png']);
});

test('a late markdown render releases its resources without replacing the current text', async () => {
	const oldRender = Promise.withResolvers<void>();
	const released: string[] = [];

	spyOn(mb.internal, 'renderMarkdown').mockImplementation(async (text, element) => {
		if (text === 'old') {
			await oldRender.promise;
		}

		element.textContent = text;
		return () => released.push(text);
	});

	mb.api.setMetadata(target('title'), 'old');

	await mountView('VIEW[{title}][text(renderMarkdown)]');

	mb.api.setMetadata(target('title'), 'new');
	await Bun.sleep(0);

	expect(host.textContent).toContain('new');

	oldRender.resolve();
	await Bun.sleep(0);

	expect(host.textContent).toContain('new');
	expect(released).toEqual(['old']);

	field.unmount();

	expect(released).toEqual(['old', 'new']);
});

test('a markdown render finishing after unmount still releases its resources', async () => {
	const pending = Promise.withResolvers<() => void>();
	let released = false;

	spyOn(mb.internal, 'renderMarkdown').mockReturnValue(pending.promise);

	await mountView('VIEW[Loading][text(renderMarkdown)]');

	field.unmount();

	pending.resolve(() => {
		released = true;
	});
	await Bun.sleep(0);

	expect(released).toBeTrue();
});

function mountTable(rows: unknown) {
	mb.api.setMetadata(target('rows'), rows);

	field = mb.api.createTableMountable(TEST_FILE_PATH, {
		bindTarget: target('rows'),
		tableHead: ['Name', 'Preview'],
		columns: ['INPUT[text:scope^name]', 'VIEW[{scope^name}][text]'],
	});

	field.mount(host);
	flushSync();
}

function editName(index: number, name: string) {
	const input = host.querySelectorAll<HTMLInputElement>('tbody input')[index];
	if (!input) {
		throw new Error(`No editable name field at index ${index}`);
	}

	input.value = name;
	input.dispatchEvent(new Event('input', { bubbles: true }));
	flushSync();
}

function removeFirstRow() {
	const remove = host.querySelector<HTMLButtonElement>('tbody button');
	if (!remove) {
		throw new Error('Missing remove button on the first row');
	}

	remove.click();
	flushSync();
}

function addRowButton() {
	const buttons = Array.from(host.querySelectorAll('button'));
	const add = buttons.find(button => button.textContent?.trim() === 'Add Row');
	if (!add) {
		throw new Error('Missing Add Row button');
	}

	return add;
}

test('table edits stay scoped to the row after removal and addition', async () => {
	mountTable([{ name: 'Ada' }, { name: 'Lin', score: 7 }]);

	editName(1, 'Grace');
	await Bun.sleep(0);

	expect(host.querySelectorAll('tbody tr')[1]?.textContent).toContain('Grace');
	expect(mb.api.getMetadata(target('rows'))).toEqual([{ name: 'Ada' }, { name: 'Grace', score: 7 }]);

	removeFirstRow();

	expect(host.querySelector<HTMLInputElement>('tbody input')?.value).toBe('Grace');

	editName(0, 'Lin');

	addRowButton().click();
	flushSync();

	editName(1, 'Sam');

	expect(mb.api.getMetadata(target('rows'))).toEqual([{ name: 'Lin', score: 7 }, { name: 'Sam' }]);
});

test('malformed rows remain removable without exposing invalid cells or shifting valid bindings', () => {
	mountTable([null, ['unexpected'], 'broken', { name: 'Ada' }]);

	expect(host.querySelectorAll<HTMLInputElement>('tbody input')).toHaveLength(1);
	expect(host.querySelectorAll('tbody tr')).toHaveLength(4);

	removeFirstRow();
	editName(0, 'Grace');

	expect(mb.api.getMetadata(target('rows'))).toEqual([['unexpected'], 'broken', { name: 'Grace' }]);
});

test('adding a row cannot replace a non-list property and recovers when the property becomes a list', () => {
	const original = { name: 'Preserve me' };
	mountTable(original);

	const add = addRowButton();
	add.click();
	flushSync();

	expect(mb.api.getMetadata(target('rows'))).toEqual(original);
	expect(add.disabled).toBeTrue();

	mb.api.setMetadata(target('rows'), []);
	flushSync();

	add.click();
	flushSync();

	expect(mb.api.getMetadata(target('rows'))).toEqual([{}]);
});
