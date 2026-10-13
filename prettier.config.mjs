import shared from '@lemons_dev/eslint-config-obsidian/prettier';
export default {
	...shared,
	...{
		plugins: ['prettier-plugin-svelte'],
		printWidth: 120,
		useTabs: true,
		tabWidth: 4,
		semi: true,
		singleQuote: true,
		arrowParens: 'avoid',
		svelteAllowShorthand: false,
	},
};
