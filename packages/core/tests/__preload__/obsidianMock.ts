import { mock } from 'bun:test';

// Obsidian ships only type declarations outside the app. Keep the runtime
// classes shared with the adapters so their instanceof checks are exercised.
export class TestFile {
	constructor(readonly path: string) {}
}

mock.module('obsidian', () => ({ TFile: TestFile, TFolder: class {}, normalizePath: (path: string) => path }));
