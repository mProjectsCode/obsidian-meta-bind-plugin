import { AbstractInputField } from 'meta-bind-core/src/fields/inputFields/AbstractInputField';
import EditorComponent from 'meta-bind-core/src/fields/inputFields/fields/Editor/EditorComponent.svelte';
import type { InputFieldSvelteComponent } from 'meta-bind-core/src/fields/inputFields/InputFieldSvelteWrapper';
import { isLiteral } from 'meta-bind-core/src/utils/Literal';

export class EditorIPF extends AbstractInputField<string, string> {
	mdUnloadCallback: (() => void) | undefined;

	protected filterValue(value: unknown): string | undefined {
		return isLiteral(value) ? value?.toString() : undefined;
	}

	protected getFallbackDefaultValue(): string {
		return '';
	}

	protected getSvelteComponent(): InputFieldSvelteComponent<string> {
		return EditorComponent as unknown as InputFieldSvelteComponent<string>;
	}

	protected rawReverseMapValue(value: string): string | undefined {
		return value;
	}

	protected rawMapValue(value: string): string {
		return value;
	}

	protected getMountArgs(): Record<string, unknown> {
		return {
			render: (el: HTMLElement, value: string) => void this.renderInElement(el, value),
			filePath: this.mountable.getFilePath(),
		};
	}

	async renderInElement(el: HTMLElement, value: string): Promise<void> {
		this.mdUnloadCallback?.();
		el.innerHTML = '';
		this.mdUnloadCallback = await this.mountable.mb.internal.renderMarkdown(
			value,
			el,
			this.mountable.getFilePath(),
		);
	}

	protected onUnmount(): void {
		super.onUnmount();

		this.mdUnloadCallback?.();
	}
}
