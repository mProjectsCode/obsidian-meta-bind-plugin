import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createObsidianPluginConfig } from '@lemons_dev/lemons-obsidian-plugin-automation';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';
import manifest from './manifest.json' with { type: 'json' };

const root = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig(({ mode }) =>
	createObsidianPluginConfig({
		root,
		mode,
		entry: 'packages/obsidian/src/main.ts',
		plugins: [
			svelte({
				onwarn(warning, handler) {
					if (warning.code !== 'state_referenced_locally') {
						handler(warning);
					}
				},
			}),
		],
		resolve: {
			alias: {
				'meta-bind-core': path.join(root, 'packages/core'),
				'meta-bind-obsidian': path.join(root, 'packages/obsidian'),
				'meta-bind-publish': path.join(root, 'packages/publish'),
			},
		},
		define: { MB_VERSION: JSON.stringify(manifest.version), MB_DEV_BUILD: mode !== 'production', MB_DEBUG: false },
	}),
);
