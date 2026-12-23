import { expect, spyOn, test } from 'bun:test';
import { MetadataManager } from 'meta-bind-core/src/metadata/MetadataManager';
import type { Metadata } from 'meta-bind-core/src/metadata/MetadataSource';
import { BindTargetStorageType } from 'meta-bind-core/src/parsers/bindTargetParser/BindTargetDeclaration';
import { parsePropPath } from 'meta-bind-core/src/utils/prop/PropParser';
import { MetaBindInternalError } from 'meta-bind-core/src/utils/errors/MetaBindErrors';
import { Signal } from 'meta-bind-core/src/utils/Signal';
import { ObsFileAPI } from 'meta-bind-obsidian/src/ObsFileAPI';
import type { ObsMetaBind } from 'meta-bind-obsidian/src/ObsMB';
import { ObsMetadataSource } from 'meta-bind-obsidian/src/ObsMetadataSource';
import { TestFile } from './__preload__/obsidianMock';

type ChangeListener = (file: TestFile, data: string, cache: { frontmatter?: Metadata }) => void;

function vault(frontmatter: Metadata) {
	const file = new TestFile('notes/today.md');
	const lookup = (path: string) => (path === file.path ? file : null);
	let changed: ChangeListener;
	const fileManager = {
		async processFrontMatter(_file: TestFile, edit: (data: Metadata) => void) {
			edit(frontmatter);
		},
	};
	const mb = {
		plugin: { registerEvent() {} },
		app: {
			vault: { getAbstractFileByPath: lookup, getFileByPath: lookup },
			fileManager,
			metadataCache: {
				on(event: string, callback: ChangeListener) {
					if (event === 'changed') {
						changed = callback;
					}
				},
				getFileCache: () => ({ frontmatter, tags: [{ tag: '#work' }] }),
			},
		},
	} as unknown as ObsMetaBind;
	const manager = new MetadataManager();
	const storageType = BindTargetStorageType.FRONTMATTER;
	manager.registerSource(new ObsMetadataSource(mb, storageType, manager));
	const target = {
		storageType,
		storagePath: file.path,
		storageProp: parsePropPath(['title']),
		listenToChildren: false,
	};
	return {
		manager,
		target,
		fileManager,
		files: new ObsFileAPI(mb),
		update: (data?: Metadata) => changed(file, '', { frontmatter: data }),
	};
}

test('Obsidian cache updates refresh a subscription and removing frontmatter clears it', () => {
	const { manager, target, update } = vault({ title: 'initial' });
	const signal = new Signal<unknown>(undefined);
	manager.subscribe('view', signal, target, () => {});
	expect(signal.get()).toBe('initial');
	update({ title: 'edited' });
	expect(signal.get()).toBe('edited');
	update();
	expect(signal.get()).toBeUndefined();
});

test('a second edit during an Obsidian save is persisted on the next cycle', async () => {
	const note = { title: 'initial', author: 'Ada' };
	const { manager, target, fileManager } = vault(note);
	const saving = Promise.withResolvers<void>();
	const save = fileManager.processFrontMatter;
	fileManager.processFrontMatter = async (file, edit) => {
		await save(file, edit);
		await saving.promise;
	};
	manager.write('first', target);
	const cycle = manager.cycle();
	expect(note.title).toBe('first');
	manager.write('second', target);
	saving.resolve();
	await cycle;
	await manager.cycle();
	expect(note).toEqual({ title: 'second', author: 'Ada' });
});

test('tag choices combine inline and YAML tags without duplicates', () => {
	const { files, target } = vault({ tag: 'work, Personal', tags: ['#Personal', 'project/tasks', null] });
	expect(files.getFileTags(target.storagePath).sort()).toEqual(['#Personal', '#project/tasks', '#work']);
	expect(files.getFileTags('missing.md')).toEqual([]);
});

test('overlapping sync ticks cannot commit an older snapshot after a newer one', async () => {
	const note = { title: 'initial' };
	const { manager, target, fileManager } = vault(note);
	const saving = Promise.withResolvers<void>();
	fileManager.processFrontMatter = async (_file, edit) => {
		const snapshot = { ...note };
		edit(snapshot);
		if (snapshot.title === 'first') {
			await saving.promise;
		}
		Object.assign(note, snapshot);
	};
	manager.write('first', target);
	const cycle = manager.cycle();
	manager.write('second', target);
	await manager.cycle();
	saving.resolve();
	await cycle;
	await manager.cycle();
	expect(note.title).toBe('second');
});

test('a failed frontmatter save is retried and stops once it succeeds', async () => {
	const note = { title: 'initial' };
	const { manager, target, fileManager } = vault(note);
	const save = spyOn(fileManager, 'processFrontMatter').mockRejectedValueOnce(new Error('Busy'));
	const warn = spyOn(console, 'warn').mockImplementation(() => {});
	try {
		manager.write('edited', target);
		await manager.cycle();
		expect(note.title).toBe('initial');
		await manager.cycle();
		expect(note.title).toBe('edited');
		await manager.cycle();
		expect(save).toHaveBeenCalledTimes(2);
	} finally {
		warn.mockRestore();
	}
});

test('uncached reads follow the vault and missing notes cannot be written', () => {
	const note = { title: 'before' };
	const { manager, target } = vault(note);
	expect(manager.read(target)).toBe('before');
	note.title = 'after';
	expect(manager.read(target)).toBe('after');
	const missing = { ...target, storagePath: 'missing.md' };
	expect(() => manager.read(missing)).toThrow(MetaBindInternalError);
	expect(() => manager.write('replacement', missing)).toThrow(MetaBindInternalError);
});
