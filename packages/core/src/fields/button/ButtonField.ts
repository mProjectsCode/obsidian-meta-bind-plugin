import type { MetaBind } from 'meta-bind-core/src';
import type { NotePosition } from 'meta-bind-core/src/config/APIConfigs';
import { RenderChildType } from 'meta-bind-core/src/config/APIConfigs';
import type { ButtonConfig, ButtonContext } from 'meta-bind-core/src/config/ButtonConfig';
import { ButtonClickContext, ButtonClickType } from 'meta-bind-core/src/config/ButtonConfig';
import ButtonComponent from 'meta-bind-core/src/utils/components/ButtonComponent.svelte';
import { Mountable } from 'meta-bind-core/src/utils/Mountable';
import { isTruthy } from 'meta-bind-core/src/utils/Utils';
import type { Component as SvelteComponent } from 'svelte';
import { mount, unmount } from 'svelte';

export class ButtonField extends Mountable {
	mb: MetaBind;
	config: ButtonConfig;
	filePath: string;
	isInline: boolean;
	position: NotePosition | undefined;
	buttonComponent?: ReturnType<SvelteComponent>;
	isInGroup: boolean;
	isPreview: boolean;

	constructor(
		mb: MetaBind,
		config: ButtonConfig,
		filePath: string,
		renderChildType: RenderChildType,
		position: NotePosition | undefined,
		isInGroup: boolean,
		isPreview: boolean,
	) {
		super();

		this.mb = mb;
		this.config = config;
		this.filePath = filePath;
		this.isInline = renderChildType === RenderChildType.INLINE;
		this.position = position;
		this.isInGroup = isInGroup;
		this.isPreview = isPreview;
	}

	protected onMount(targetEl: HTMLElement): void {
		this.mb.domHelpers.empty(targetEl);
		this.mb.domHelpers.removeAllClasses(targetEl);
		this.mb.domHelpers.addClasses(targetEl, ['mb-button', this.isInline ? 'mb-button-inline' : 'mb-button-block']);

		if (!this.isInline && !this.isPreview && !this.isInGroup) {
			if (this.config.id) {
				this.mb.buttonManager.addButton(this.filePath, this.config);
			}
			if (this.config.hidden) {
				return;
			}
		}

		if (this.config.class) {
			this.mb.domHelpers.addClasses(
				targetEl,
				this.config.class.split(' ').filter(x => x !== ''),
			);
		}

		this.buttonComponent = mount(ButtonComponent, {
			target: targetEl,
			props: {
				mb: this.mb,
				icon: this.config.icon,
				variant: this.config.style,
				label: this.config.label,
				tooltip: isTruthy(this.config.tooltip) ? this.config.tooltip : undefined,
				cssStyle: this.config.cssStyle,
				backgroundImage: isTruthy(this.config.backgroundImage)
					? this.mb.internal.imagePathToUri(this.config.backgroundImage!)
					: undefined,
				onclick: async (event: MouseEvent): Promise<void> => {
					await this.mb.buttonActionRunner.runButtonActions(
						this.config,
						this.filePath,
						this.getContext(),
						ButtonClickContext.fromMouseEvent(event, ButtonClickType.LEFT),
					);
				},
				onauxclick: async (event: MouseEvent): Promise<void> => {
					await this.mb.buttonActionRunner.runButtonActions(
						this.config,
						this.filePath,
						this.getContext(),
						ButtonClickContext.fromMouseEvent(event, ButtonClickType.MIDDLE),
					);
				},
			},
		});
	}

	public getContext(): ButtonContext {
		return {
			position: this.position?.getPosition(),
			isInGroup: this.isInGroup,
			isInline: this.isInline,
		};
	}

	protected onUnmount(): void {
		if (this.buttonComponent) {
			void unmount(this.buttonComponent);
		}

		if (!this.isInline && !this.isPreview && !this.isInGroup) {
			if (this.config?.id) {
				this.mb.buttonManager.removeButton(this.filePath, this.config.id);
			}
		}
	}
}
