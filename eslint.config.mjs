import { fileURLToPath } from 'node:url';
import { createCIConfig } from '@lemons_dev/eslint-config-obsidian';
import svelteConfig from './svelte.config.mjs';

export default createCIConfig({
	root: fileURLToPath(new URL('.', import.meta.url)),
	// Test execution and type checking remain enabled; lint covers implementation and tools.
	ignores: [
		'**/*.test.*',
		'**/*.tests.*',
		'**/*.spec.*',
		'**/*.specs.*',
		'**/test/**',
		'**/tests/**',
		'**/__tests__/**',
		'**/mocks/**',
		'**/__mocks__/**',
		'**/testUtils**',
		'**/e2e-tests/**',
	],
	host: ['packages/obsidian/src/**'],
	workers: [],
	svelteConfig,
	overrides: [
		// Vite injects these constants into the core, Obsidian, and Publish bundles.
		{
			files: ['packages/core/src/**', 'packages/obsidian/src/**', 'packages/publish/src/**'],
			languageOptions: { globals: { MB_DEBUG: 'readonly', MB_VERSION: 'readonly', MB_DEV_BUILD: 'readonly' } },
		},
		// Obsidian Publish supplies this global; its declaration is in obsidian/publish.d.ts.
		{ files: ['packages/publish/src/**'], languageOptions: { globals: { publish: 'readonly' } } },
		// Core remains independent of either host. Host packages must not depend on each other.
		{
			files: ['packages/core/src/**'],
			rules: {
				'no-restricted-imports': [
					'error',
					{
						patterns: [
							'obsidian',
							'meta-bind-obsidian',
							'meta-bind-obsidian/*',
							'meta-bind-publish',
							'meta-bind-publish/*',
						],
					},
				],
			},
		},
		{
			files: ['packages/obsidian/src/**'],
			rules: { 'no-restricted-imports': ['error', { patterns: ['meta-bind-publish', 'meta-bind-publish/*'] }] },
		},
		{
			files: ['packages/publish/src/**'],
			rules: { 'no-restricted-imports': ['error', { patterns: ['meta-bind-obsidian', 'meta-bind-obsidian/*'] }] },
		},
	],
});
