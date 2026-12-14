import { beforeEach, describe, expect, type Mock, spyOn, test } from 'bun:test';
import { TestMetadataSource } from 'meta-bind-core/src/metadata/InternalMetadataSources';
import {
	METADATA_CACHE_EXTERNAL_WRITE_LOCK_DURATION,
	METADATA_CACHE_INACTIVE_CYCLE_THRESHOLD,
	hasUpdateOverlap,
	metadataPathHasUpdateOverlap,
	MetadataManager,
} from 'meta-bind-core/src/metadata/MetadataManager';
import { type Metadata } from 'meta-bind-core/src/metadata/MetadataSource';
import { MetadataSubscription } from 'meta-bind-core/src/metadata/MetadataSubscription';
import {
	type BindTargetDeclaration,
	BindTargetStorageType,
} from 'meta-bind-core/src/parsers/bindTargetParser/BindTargetDeclaration';
import { MetaBindBindTargetError } from 'meta-bind-core/src/utils/errors/MetaBindErrors';
import { parsePropPath } from 'meta-bind-core/src/utils/prop/PropParser';
import { type ListenerCallback, Signal } from 'meta-bind-core/src/utils/Signal';
import { getUUID } from 'meta-bind-core/src/utils/Utils';

const testFilePath = 'testFile';
const otherFilePath = 'otherFile';

function subscribe(
	manager: MetadataManager,
	bindTarget: BindTargetDeclaration,
): { subscription: MetadataSubscription; signal: Signal<unknown>; spy: Mock<ListenerCallback<unknown>> } {
	const signal = new Signal<unknown>(undefined);
	const spy = spyOn(signal, 'set');
	const subscription = manager.subscribe(getUUID(), signal, bindTarget, () => {});
	return {
		subscription: subscription,
		signal: signal,
		spy: spy,
	};
}

function createBindTarget(file: string, path: string[], listenToChildren: boolean = false): BindTargetDeclaration {
	return {
		storageType: BindTargetStorageType.FRONTMATTER,
		storagePath: file,
		storageProp: parsePropPath(path),
		listenToChildren: listenToChildren,
	};
}

function externalUpdate(manager: MetadataManager, filePath: string, value: Metadata): void {
	const source = manager.sources.get(BindTargetStorageType.FRONTMATTER);
	if (source) {
		manager.onExternalUpdate(source, filePath, value);
	}
}

describe('metadata manager', () => {
	let manager: MetadataManager;

	beforeEach(() => {
		manager = new MetadataManager();
		const testSource = new TestMetadataSource(BindTargetStorageType.FRONTMATTER, manager, {
			[testFilePath]: { var1: 1, var2: 2 },
			[otherFilePath]: { var1: 1, var2: 2 },
		});
		manager.registerSource(testSource);
	});

	test('subscribing should change the signal value to the current cache value', () => {
		const s1 = subscribe(manager, createBindTarget(testFilePath, ['var1']));

		expect(s1.signal.get()).toBe(1);
		expect(s1.spy).toHaveBeenCalledTimes(1);
		expect(s1.spy.mock.calls).toEqual([[1]]);
	});

	test('unsubscribing should not change the signal value', () => {
		const s1 = subscribe(manager, createBindTarget(testFilePath, ['var1']));
		s1.subscription.unsubscribe();

		expect(s1.signal.get()).toBe(1);
		expect(s1.spy).toHaveBeenCalledTimes(1);
		expect(s1.spy.mock.calls).toEqual([[1]]);
	});

	test('should update on external update', () => {
		const s1 = subscribe(manager, createBindTarget(testFilePath, ['var1']));

		expect(s1.signal.get()).toBe(1);
		expect(s1.spy).toHaveBeenCalledTimes(1);
		expect(s1.spy.mock.calls).toEqual([[1]]);

		externalUpdate(manager, testFilePath, { var1: 5 });

		expect(s1.signal.get()).toBe(5);
		expect(s1.spy).toHaveBeenCalledTimes(2);
		expect(s1.spy.mock.calls).toEqual([[1], [5]]);
	});

	test('should not update on external update after unsubscribing', () => {
		const s1 = subscribe(manager, createBindTarget(testFilePath, ['var1']));
		s1.subscription.unsubscribe();

		externalUpdate(manager, testFilePath, { var1: 5 });

		expect(s1.signal.get()).toBe(1);
		expect(s1.spy).toHaveBeenCalledTimes(1);
		expect(s1.spy.mock.calls).toEqual([[1]]);
	});

	test('should update all changed subscriptions on external update', () => {
		const s1 = subscribe(manager, createBindTarget(testFilePath, ['var1']));
		const s2 = subscribe(manager, createBindTarget(testFilePath, ['var2']));

		externalUpdate(manager, testFilePath, { var1: 5, var2: 6 });

		expect(s1.signal.get()).toBe(5);
		expect(s1.spy).toHaveBeenCalledTimes(2);
		expect(s1.spy.mock.calls).toEqual([[1], [5]]);

		expect(s2.signal.get()).toBe(6);
		expect(s2.spy).toHaveBeenCalledTimes(2);
		expect(s2.spy.mock.calls).toEqual([[2], [6]]);
	});

	test('should update only changed subscriptions on external update', () => {
		const s1 = subscribe(manager, createBindTarget(testFilePath, ['var1']));
		const s2 = subscribe(manager, createBindTarget(testFilePath, ['var2']));

		externalUpdate(manager, testFilePath, { var1: 5, var2: 2 });

		expect(s1.signal.get()).toBe(5);
		expect(s1.spy).toHaveBeenCalledTimes(2);
		expect(s1.spy.mock.calls).toEqual([[1], [5]]);

		expect(s2.signal.get()).toBe(2);
		expect(s2.spy).toHaveBeenCalledTimes(1);
		expect(s2.spy.mock.calls).toEqual([[2]]);
	});

	test('should not update self', () => {
		const s1 = subscribe(manager, createBindTarget(testFilePath, ['var1']));

		s1.subscription.write(5);

		expect(s1.signal.get()).toBe(1);
		expect(s1.spy).toHaveBeenCalledTimes(1);
		expect(s1.spy.mock.calls).toEqual([[1]]);
	});

	test('should update different values independently', () => {
		const s1 = subscribe(manager, createBindTarget(testFilePath, ['var1']));
		const s2 = subscribe(manager, createBindTarget(otherFilePath, ['var1']));

		externalUpdate(manager, testFilePath, { var1: 5 });

		expect(s1.signal.get()).toBe(5);
		expect(s1.spy).toHaveBeenCalledTimes(2);
		expect(s1.spy.mock.calls).toEqual([[1], [5]]);

		expect(s2.signal.get()).toBe(1);
		expect(s2.spy).toHaveBeenCalledTimes(1);
		expect(s2.spy.mock.calls).toEqual([[1]]);
	});

	test('should delete inactive cache items after threshold cycles', async () => {
		const source = manager.getSource(BindTargetStorageType.FRONTMATTER);
		if (source === undefined) {
			throw new Error('source not found');
		}

		const s1 = subscribe(manager, createBindTarget(testFilePath, ['var1']));
		s1.subscription.unsubscribe();

		expect(source.getCacheItemForStoragePath(testFilePath)).toBeDefined();

		for (let i = 0; i <= METADATA_CACHE_INACTIVE_CYCLE_THRESHOLD; i++) {
			await manager.cycle();
		}

		expect(source.getCacheItemForStoragePath(testFilePath)).toBeUndefined();
	});

	test('should ignore external updates while external write lock is active', async () => {
		const s1 = subscribe(manager, createBindTarget(testFilePath, ['var1']));

		s1.subscription.write(10);
		externalUpdate(manager, testFilePath, { var1: 99 });

		expect(s1.signal.get()).toBe(1);
		expect(s1.spy).toHaveBeenCalledTimes(1);

		for (let i = 0; i < METADATA_CACHE_EXTERNAL_WRITE_LOCK_DURATION; i++) {
			await manager.cycle();
		}

		externalUpdate(manager, testFilePath, { var1: 99 });

		expect(s1.signal.get()).toBe(99);
		expect(s1.spy).toHaveBeenCalledTimes(2);
		expect(s1.spy.mock.calls).toEqual([[1], [99]]);
	});

	test('should throw when setting unknown default source', () => {
		expect(() => manager.setDefaultSource('does-not-exist')).toThrow();
	});

	test('should delete all subscriptions for a storage path deletion', () => {
		const callbacks = {
			onDelete1: () => {},
			onDelete2: () => {},
		};
		const onDelete1Spy = spyOn(callbacks, 'onDelete1');
		const onDelete2Spy = spyOn(callbacks, 'onDelete2');

		const s1 = manager.subscribe(
			getUUID(),
			new Signal<unknown>(undefined),
			createBindTarget(testFilePath, ['var1']),
			callbacks.onDelete1,
		);
		const s2 = manager.subscribe(
			getUUID(),
			new Signal<unknown>(undefined),
			createBindTarget(testFilePath, ['var2']),
			callbacks.onDelete2,
		);

		manager.onStoragePathDeleted(testFilePath);

		expect(s1.deleted).toBe(true);
		expect(s2.deleted).toBe(true);
		expect(onDelete1Spy).toHaveBeenCalledTimes(1);
		expect(onDelete2Spy).toHaveBeenCalledTimes(1);
	});

	test('should delete all subscriptions for a storage path rename', () => {
		const callbacks = {
			onDelete1: () => {},
			onDelete2: () => {},
		};
		const onDelete1Spy = spyOn(callbacks, 'onDelete1');
		const onDelete2Spy = spyOn(callbacks, 'onDelete2');

		const s1 = manager.subscribe(
			getUUID(),
			new Signal<unknown>(undefined),
			createBindTarget(testFilePath, ['var1']),
			callbacks.onDelete1,
		);
		const s2 = manager.subscribe(
			getUUID(),
			new Signal<unknown>(undefined),
			createBindTarget(testFilePath, ['var2']),
			callbacks.onDelete2,
		);

		manager.onStoragePathRenamed(testFilePath, 'renamedFile');

		expect(s1.deleted).toBe(true);
		expect(s2.deleted).toBe(true);
		expect(onDelete1Spy).toHaveBeenCalledTimes(1);
		expect(onDelete2Spy).toHaveBeenCalledTimes(1);
	});

	test('should detect a derived subscription dependency loop', () => {
		manager.subscribeDerived(
			'd1',
			createBindTarget(testFilePath, ['var1']),
			[createBindTarget(testFilePath, ['var2'])],
			[new Signal<unknown>(undefined)],
			() => 1,
			() => {},
		);

		expect(() =>
			manager.subscribeDerived(
				'd2',
				createBindTarget(testFilePath, ['var2']),
				[createBindTarget(testFilePath, ['var1'])],
				[new Signal<unknown>(undefined)],
				() => 2,
				() => {},
			),
		).toThrow(MetaBindBindTargetError);
	});

	test('should cascade derived subscriptions', async () => {
		const targetA = createBindTarget(testFilePath, ['a']);
		const targetB = createBindTarget(testFilePath, ['b']);
		const targetC = createBindTarget(testFilePath, ['c']);
		const targetD = createBindTarget(testFilePath, ['d']);

		manager.write(1, targetA);

		const signalA = new Signal<unknown>(undefined);
		const signalB = new Signal<unknown>(undefined);
		const signalC = new Signal<unknown>(undefined);

		const cWrites: unknown[] = [];
		const dWrites: unknown[] = [];

		manager.subscribe(getUUID(), new Signal<unknown>(undefined), targetC, () => {});
		manager.subscribe(getUUID(), new Signal<unknown>(undefined), targetD, () => {});

		manager.subscribeDerived(
			'b',
			targetB,
			[targetA],
			[signalA],
			async () => {
				await new Promise(resolve => setTimeout(resolve, 0));
				return Number(signalA.get()) + 1;
			},
			() => {},
		);

		manager.subscribeDerived(
			'c',
			targetC,
			[targetB],
			[signalB],
			() => {
				const value = Number(signalB.get() ?? 0) + 1;
				cWrites.push(value);
				return value;
			},
			() => {},
		);

		manager.subscribeDerived(
			'd',
			targetD,
			[targetC],
			[signalC],
			() => {
				const value = Number(signalC.get() ?? 0) + 1;
				dWrites.push(value);
				return value;
			},
			() => {},
		);

		for (let i = 0; i < 10; i++) {
			await new Promise(resolve => setTimeout(resolve, 0));
		}

		expect(manager.read(targetB)).toBe(2);
		expect(manager.read(targetC)).toBe(3);
		expect(manager.read(targetD)).toBe(4);

		expect(cWrites).toEqual([1, 3]);
		expect(dWrites).toEqual([1, 2, 4]);
	});
});

describe('metadata manager write-back', () => {
	let manager: MetadataManager;
	let testSource: TestMetadataSource;

	beforeEach(() => {
		manager = new MetadataManager();
		testSource = new TestMetadataSource(BindTargetStorageType.FRONTMATTER, manager, {
			[testFilePath]: { var1: 1, var2: 2 },
		});
		manager.registerSource(testSource);
	});

	test('should not lose a write that lands while the write-back is in progress', async () => {
		const bindTarget = createBindTarget(testFilePath, ['var1']);
		subscribe(manager, bindTarget);

		manager.write(42, bindTarget);
		const cacheItem = testSource.getCacheItems()[0];

		// record what each write-back sees, since `data` already holds the newest value right after a write
		const syncedData: Metadata[] = [];
		const originalSync = testSource.syncExternal.bind(testSource);
		// hold the first write-back open, so that a second write can land while it is awaited
		let releaseSync: () => void = () => {};
		const syncSpy = spyOn(testSource, 'syncExternal')
			.mockImplementationOnce(item => {
				syncedData.push(structuredClone(item.data));
				return new Promise<void>(resolve => (releaseSync = resolve));
			})
			.mockImplementation(item => {
				syncedData.push(structuredClone(item.data));
				return originalSync(item);
			});

		const cyclePromise = manager.cycle();
		expect(syncSpy).toHaveBeenCalledTimes(1);

		// this write lands during the await; the write-back in progress has already read the old value
		manager.write(43, bindTarget);
		releaseSync();
		await cyclePromise;

		// the second write has not been written back yet, so the cache item must still be dirty
		expect(cacheItem.dirty).toBe(true);

		// the next cycle writes it back
		await manager.cycle();

		expect(syncSpy).toHaveBeenCalledTimes(2);
		expect(syncedData[0].var1).toBe(42);
		expect(syncedData[1].var1).toBe(43);
		expect(cacheItem.dirty).toBe(false);
	});

	test('should keep a cache item dirty when its write-back fails', async () => {
		const bindTarget = createBindTarget(testFilePath, ['var1']);
		subscribe(manager, bindTarget);

		manager.write(42, bindTarget);
		const cacheItem = testSource.getCacheItems()[0];

		const warnSpy = spyOn(console, 'warn').mockImplementation(() => {});
		const syncSpy = spyOn(testSource, 'syncExternal').mockImplementationOnce(() =>
			Promise.reject(new Error('sync failed')),
		);

		await manager.cycle();
		warnSpy.mockRestore();

		expect(cacheItem.dirty).toBe(true);

		await manager.cycle();

		expect(syncSpy).toHaveBeenCalledTimes(2);
		expect(cacheItem.dirty).toBe(false);
	});

	test('should not garbage collect an inactive cache item while a newer write waits to be synced', async () => {
		const bindTarget = createBindTarget(testFilePath, ['var1']);
		const s1 = subscribe(manager, bindTarget);

		manager.write(42, bindTarget);
		s1.subscription.unsubscribe();

		// the item has no listeners and this cycle pushes it past the inactivity threshold
		const cacheItem = testSource.getCacheItems()[0];
		cacheItem.cyclesWithoutListeners = METADATA_CACHE_INACTIVE_CYCLE_THRESHOLD;

		// hold the write-back open, so that a second write can land while it is awaited
		const originalSync = testSource.syncExternal.bind(testSource);
		let releaseSync: () => void = () => {};
		spyOn(testSource, 'syncExternal')
			.mockImplementationOnce(item => {
				const data = structuredClone(item.data);
				return new Promise<void>(resolve => {
					releaseSync = (): void => {
						testSource.externalMetadata[testFilePath] = data;
						resolve();
					};
				});
			})
			.mockImplementation(item => originalSync(item));

		const cyclePromise = manager.cycle();
		manager.write(43, bindTarget);
		releaseSync();
		await cyclePromise;

		// the newer write has not been synced yet, so the item must not be dropped
		expect(cacheItem.dirty).toBe(true);
		expect(testSource.getCacheItems()).toContain(cacheItem);

		// the next cycle syncs it, and then the clean item is collected as before
		await manager.cycle();

		expect(testSource.externalMetadata[testFilePath].var1).toBe(43);
		expect(testSource.getCacheItems().length).toBe(0);
	});

	test('should not garbage collect an inactive cache item when a write lands during a failed write-back', async () => {
		const bindTarget = createBindTarget(testFilePath, ['var1']);
		const s1 = subscribe(manager, bindTarget);

		manager.write(42, bindTarget);
		s1.subscription.unsubscribe();

		const cacheItem = testSource.getCacheItems()[0];
		cacheItem.cyclesWithoutListeners = METADATA_CACHE_INACTIVE_CYCLE_THRESHOLD;

		// hold the write-back open, then let it fail after a second write has landed
		const syncedData: Metadata[] = [];
		const originalSync = testSource.syncExternal.bind(testSource);
		let failSync: () => void = () => {};
		const warnSpy = spyOn(console, 'warn').mockImplementation(() => {});
		spyOn(testSource, 'syncExternal')
			.mockImplementationOnce(
				() =>
					new Promise<void>((_resolve, reject) => (failSync = (): void => reject(new Error('sync failed')))),
			)
			.mockImplementation(item => {
				syncedData.push(structuredClone(item.data));
				return originalSync(item);
			});

		const cyclePromise = manager.cycle();
		manager.write(43, bindTarget);
		failSync();
		await cyclePromise;
		warnSpy.mockRestore();

		// the newer write has not been synced yet, so the item must not be dropped
		expect(cacheItem.dirty).toBe(true);
		expect(testSource.getCacheItems()).toContain(cacheItem);

		await manager.cycle();

		expect(syncedData.length).toBe(1);
		expect(syncedData[0].var1).toBe(43);
		expect(testSource.getCacheItems().length).toBe(0);
	});

	test('should not garbage collect an inactive cache item when a write lands after its write-back failed in the same cycle', async () => {
		const bindTargetA = createBindTarget(testFilePath, ['var1']);
		const bindTargetB = createBindTarget(otherFilePath, ['var1']);
		const sA = subscribe(manager, bindTargetA);
		const sB = subscribe(manager, bindTargetB);

		manager.write(42, bindTargetA);
		manager.write(42, bindTargetB);
		sA.subscription.unsubscribe();
		sB.subscription.unsubscribe();

		const [itemA, itemB] = testSource.getCacheItems();
		expect(itemA.storagePath).toBe(testFilePath);
		expect(itemB.storagePath).toBe(otherFilePath);
		itemA.cyclesWithoutListeners = METADATA_CACHE_INACTIVE_CYCLE_THRESHOLD;
		itemB.cyclesWithoutListeners = METADATA_CACHE_INACTIVE_CYCLE_THRESHOLD;

		// A's write-back fails at once, while B's is held open, so the cycle is still running after A has failed
		const syncedA: Metadata[] = [];
		const originalSync = testSource.syncExternal.bind(testSource);
		let failedA = false;
		let releaseB: (() => void) | undefined;
		const warnSpy = spyOn(console, 'warn').mockImplementation(() => {});
		spyOn(testSource, 'syncExternal').mockImplementation(item => {
			if (item.storagePath === testFilePath) {
				if (!failedA) {
					failedA = true;
					return Promise.reject(new Error('sync failed'));
				}
				syncedA.push(structuredClone(item.data));
			} else if (releaseB === undefined) {
				return new Promise<void>(resolve => (releaseB = resolve));
			}
			return originalSync(item);
		});

		const cyclePromise = manager.cycle();
		// let A's failure settle, then write to A before the cycle ends
		await new Promise(resolve => setTimeout(resolve, 0));
		manager.write(43, bindTargetA);
		releaseB?.();
		await cyclePromise;
		warnSpy.mockRestore();

		// the newer write to A has not been synced yet, so A must not be dropped
		expect(itemA.dirty).toBe(true);
		expect(testSource.getCacheItems()).toContain(itemA);

		await manager.cycle();

		expect(syncedA.length).toBe(1);
		expect(syncedA[0].var1).toBe(43);
	});

	test('should still garbage collect an inactive cache item whose write-back fails', async () => {
		const bindTarget = createBindTarget(testFilePath, ['var1']);
		const s1 = subscribe(manager, bindTarget);

		manager.write(42, bindTarget);
		s1.subscription.unsubscribe();

		const cacheItem = testSource.getCacheItems()[0];
		cacheItem.cyclesWithoutListeners = METADATA_CACHE_INACTIVE_CYCLE_THRESHOLD;

		const warnSpy = spyOn(console, 'warn').mockImplementation(() => {});
		spyOn(testSource, 'syncExternal').mockImplementation(() => Promise.reject(new Error('sync failed')));

		await manager.cycle();
		warnSpy.mockRestore();

		// a write-back that fails is not retried for ever on an inactive item; this is the behaviour before the fix
		expect(testSource.getCacheItems().length).toBe(0);
	});
});

describe('metadata overlap helpers', () => {
	test('metadataPathHasUpdateOverlap should respect listenToChildren for parent listeners', () => {
		const parent = parsePropPath(['foo', 'bar']);
		const child = parsePropPath(['foo', 'bar', 'baz']);

		expect(metadataPathHasUpdateOverlap(parent, child, false)).toBe(true);
		expect(metadataPathHasUpdateOverlap(child, parent, false)).toBe(false);
		expect(metadataPathHasUpdateOverlap(child, parent, true)).toBe(true);
	});

	test('hasUpdateOverlap should return false for different storage path or type', () => {
		const base = createBindTarget(testFilePath, ['foo']);
		const differentPath = createBindTarget(otherFilePath, ['foo']);
		const differentType: BindTargetDeclaration = {
			...base,
			storageType: BindTargetStorageType.MEMORY,
		};

		expect(hasUpdateOverlap(base, differentPath)).toBe(false);
		expect(hasUpdateOverlap(base, differentType)).toBe(false);
	});
});
