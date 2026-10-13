import { fileURLToPath } from 'node:url';
import { createCIConfig } from '@lemons_dev/eslint-config-obsidian';
import svelteConfig from './svelte.config.mjs';

export default createCIConfig({
	root: fileURLToPath(new URL('.', import.meta.url)),
	host: ['packages/obsidian/src/**'],
	workers: [],
	svelteConfig,
	overrides: [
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
