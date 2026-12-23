<!-- Inspired by https://github.com/marcusolsson/obsidian-svelte -->

<script lang="ts">
	import { ButtonStyleType } from 'meta-bind-core/src/config/ButtonConfig';
	import type { Snippet } from 'svelte';

	const {
		variant = ButtonStyleType.DEFAULT,
		disabled = false,
		tooltip = '',
		classes = '',
		onclick = () => {},
		children,
	}: {
		variant?: ButtonStyleType;
		disabled?: boolean;
		tooltip?: string;
		classes?: string;
		onclick?: (e: MouseEvent) => void | Promise<void>;
		children: Snippet;
	} = $props();
</script>

<button
	class={[
		'mb-button-inner',
		classes,
		{
			'mod-cta': variant === ButtonStyleType.PRIMARY,
			'mod-destructive': variant === ButtonStyleType.DESTRUCTIVE,
			'mod-plain': variant === ButtonStyleType.PLAIN,
			disabled,
		},
	]}
	aria-label={tooltip}
	onclick={onclick}
	disabled={disabled}
>
	{@render children()}
</button>
