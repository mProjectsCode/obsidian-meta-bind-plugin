import { ViewFieldArgumentType } from 'meta-bind-core/src/config/FieldConfigs';
import { AbstractViewField } from 'meta-bind-core/src/fields/viewFields/AbstractViewField';
import type { ViewFieldMountable } from 'meta-bind-core/src/fields/viewFields/ViewFieldMountable';
import type { ViewFieldVariable } from 'meta-bind-core/src/fields/viewFields/ViewFieldVariable';
import { ErrorLevel, MetaBindExpressionError } from 'meta-bind-core/src/utils/errors/MetaBindErrors';
import { stringifyUnknown } from 'meta-bind-core/src/utils/Literal';
import { Signal } from 'meta-bind-core/src/utils/Signal';
import { getUUID } from 'meta-bind-core/src/utils/Utils';

export class TextVF extends AbstractViewField<string> {
	textParts?: (string | ViewFieldVariable)[];
	renderMarkdown: boolean;
	markdownUnloadCallback?: () => void;

	constructor(mountable: ViewFieldMountable) {
		super(mountable);

		this.renderMarkdown = false;
	}

	protected buildVariables(): void {
		this.textParts = [];

		let varCounter = 0;
		this.variables = [];

		for (const entry of this.mountable.getDeclaration().templateDeclaration ?? []) {
			if (typeof entry !== 'string') {
				const variable: ViewFieldVariable = {
					bindTargetDeclaration: entry,
					metadataSignal: new Signal<unknown>(undefined),
					uuid: getUUID(),
					contextName: `MB_VAR_${varCounter}`,
				};

				this.variables.push(variable);

				this.textParts.push(variable);
				varCounter += 1;
			} else {
				this.textParts.push(entry);
			}
		}
	}

	protected computeValue(): string {
		if (!this.textParts) {
			throw new MetaBindExpressionError({
				errorLevel: ErrorLevel.CRITICAL,
				effect: 'failed to evaluate text view field',
				cause: 'content parts is undefined',
			});
		}

		return this.textParts
			.map<string>(x => {
				if (typeof x === 'string') {
					return x;
				}

				return stringifyUnknown(
					x.metadataSignal.get(),
					this.mountable.mb.getSettings().viewFieldDisplayNullAsEmpty,
				);
			})
			.join('');
	}

	protected mapValue(value: string): unknown {
		return value;
	}

	protected onInitialRender(container: HTMLElement): void {
		this.renderMarkdown = this.mountable.getArgument(ViewFieldArgumentType.RENDER_MARKDOWN)?.value ?? false;

		if (this.renderMarkdown) {
			this.mb.domHelpers.addClass(container, 'mb-view-markdown');
		}
	}

	protected async onRerender(container: HTMLElement, value: string | undefined): Promise<void> {
		const text = stringifyUnknown(value, this.mountable.mb.getSettings().viewFieldDisplayNullAsEmpty) ?? '';

		if (this.renderMarkdown) {
			this.markdownUnloadCallback?.();
			this.markdownUnloadCallback = undefined;
			// Each render owns its DOM, even if a previous render finishes later.
			const content = container.ownerDocument.createElement('div');
			container.replaceChildren(content);
			const unload = await this.mb.internal.renderMarkdown(text, content, this.mountable.getFilePath());
			if (!this.isMounted() || content.parentElement !== container) {
				unload();
				return;
			}
			this.markdownUnloadCallback = unload;
		} else {
			container.innerText = text;
		}
	}

	protected onUnmount(): void {
		super.onUnmount();
		this.markdownUnloadCallback?.();
		this.markdownUnloadCallback = undefined;
	}
}
