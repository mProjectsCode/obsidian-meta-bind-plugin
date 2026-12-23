import type { MetaBind } from 'meta-bind-core/src';
import { InputFieldArgumentType } from 'meta-bind-core/src/config/FieldConfigs';
import { getBindingIssue } from 'meta-bind-core/src/fields/inputFields/InputFieldBinding';
import type { InputFieldMountable } from 'meta-bind-core/src/fields/inputFields/InputFieldMountable';
import type { InputFieldSvelteComponent } from 'meta-bind-core/src/fields/inputFields/InputFieldSvelteWrapper';
import { InputFieldSvelteWrapper } from 'meta-bind-core/src/fields/inputFields/InputFieldSvelteWrapper';
import type { MetadataSubscription } from 'meta-bind-core/src/metadata/MetadataSubscription';
import { Mountable } from 'meta-bind-core/src/utils/Mountable';
import { MappedSignal } from 'meta-bind-core/src/utils/Signal';

export abstract class AbstractInputField<
	MetadataValueType,
	ComponentValueType,
	SvelteExports = object,
> extends Mountable {
	readonly mb: MetaBind;
	readonly mountable: InputFieldMountable;

	svelteWrapper?: InputFieldSvelteWrapper<ComponentValueType, SvelteExports>;
	inputSignal?: MappedSignal<unknown, MetadataValueType>;

	private metadataSubscription?: MetadataSubscription;
	private mountTarget?: HTMLElement;
	private status?: HTMLElement;
	private storedValue: unknown;

	constructor(mountable: InputFieldMountable) {
		super();

		this.mountable = mountable;
		this.mb = mountable.mb;
	}

	protected abstract getSvelteComponent(): InputFieldSvelteComponent<ComponentValueType, SvelteExports>;

	/**
	 * Takes in any value and returns the value if it is type of `T`, `undefined` otherwise.
	 *
	 * @param value
	 */
	protected abstract filterValue(value: unknown): MetadataValueType | undefined;

	protected abstract getFallbackDefaultValue(): ComponentValueType;

	/**
	 * Maps a metadata value to a component value. If the value can't be mapped, the function should return `undefined`.
	 *
	 * @param value
	 */
	protected abstract rawReverseMapValue(value: MetadataValueType): ComponentValueType | undefined;

	protected abstract rawMapValue(value: ComponentValueType): MetadataValueType;

	private reverseMapValue(value: MetadataValueType): ComponentValueType {
		const mappedValue = this.rawReverseMapValue(value);
		if (mappedValue !== undefined) {
			return mappedValue;
		}
		const mappedDefaultValue = this.rawReverseMapValue(this.getDefaultValue());
		if (mappedDefaultValue !== undefined) {
			return mappedDefaultValue;
		}
		return this.getFallbackDefaultValue();
	}

	private mapValue(value: ComponentValueType): MetadataValueType {
		return this.rawMapValue(value);
	}

	/**
	 * Get the metadata value that the input field currently has.
	 */
	public getValue(): MetadataValueType {
		if (!this.inputSignal) {
			return this.getDefaultValue();
		}
		return this.inputSignal.get();
	}

	/**
	 * Get the internal representation of the metadata value that the input field currently has.
	 */
	public getInternalValue(): ComponentValueType {
		return this.reverseMapValue(this.getValue());
	}

	/**
	 * Set the value of this input field as if the user updated the field.
	 *
	 * @param value
	 */
	public setValue(value: MetadataValueType): void {
		const current = this.metadataSubscription
			? this.mb.metadataManager.readShortLived(this.metadataSubscription.bindTarget)
			: this.storedValue;
		if (getBindingIssue(this.mountable.declaration.inputFieldType, current)) {
			this.receiveValue(structuredClone(current));
			return;
		}

		this.metadataSubscription?.write(value);
		this.storedValue = value;
		this.inputSignal?.setDirect(value);
	}

	/**
	 * Set the value of this input field as if the user updated the field.
	 *
	 * @param value
	 */
	public setInternalValue(value: ComponentValueType): void {
		this.setValue(this.mapValue(value));
	}

	protected getValueNotice(): string {
		return '';
	}

	public getStoredValue(): unknown {
		return this.storedValue;
	}

	public receiveValue(value: unknown): void {
		this.storedValue = value;
		this.inputSignal?.set(value);
	}

	protected updatePresentation(): void {
		this.updateDataAttributes(this.getInternalValue());
		const issue = getBindingIssue(this.mountable.declaration.inputFieldType, this.storedValue);
		if (this.mountTarget) {
			this.mountTarget.inert = !!issue;
		}
		if (this.status) {
			const notice = issue ?? this.getValueNotice();
			if (this.status.textContent !== notice) {
				this.status.textContent = notice;
			}
			this.status.hidden = !notice;
		}
	}

	public getDefaultValue(): MetadataValueType {
		const defaultValueArgument = this.mountable.getArgument(InputFieldArgumentType.DEFAULT_VALUE);
		if (defaultValueArgument === undefined) {
			return this.mapValue(this.getFallbackDefaultValue());
		}
		const filteredValue = this.filterValue(defaultValueArgument.value);
		if (filteredValue !== undefined) {
			return filteredValue;
		} else {
			return this.mapValue(this.getFallbackDefaultValue());
		}
	}

	/**
	 * Attaches the internal value to the mount target as a data attribute.
	 * This way users can style the component based on the internal value.
	 *
	 * @param internalValue
	 */
	private updateDataAttributes(internalValue: ComponentValueType): void {
		if (this.mountTarget) {
			this.mountTarget.dataset.internalValue = JSON.stringify(internalValue);
		}
	}

	protected getMountArgs(): Record<string, unknown> {
		return {};
	}

	protected onMount(targetEl: HTMLElement): void {
		this.mountTarget = targetEl;
		this.status = targetEl.ownerDocument.createElement('span');
		this.status.className = 'mb-input-status';
		targetEl.after(this.status);
		this.status.setAttribute('role', 'status');

		this.svelteWrapper = new InputFieldSvelteWrapper<ComponentValueType, SvelteExports>(
			this.mb,
			this.getSvelteComponent(),
			value => this.setInternalValue(value),
		);

		this.inputSignal = new MappedSignal<unknown, MetadataValueType>(
			undefined,
			(value: unknown): MetadataValueType => {
				const filteredValue = this.filterValue(value);
				if (filteredValue !== undefined) {
					return filteredValue;
				} else {
					return this.getDefaultValue();
				}
			},
		);

		// listener to update the svelte component
		this.inputSignal.registerListener({
			callback: value => this.svelteWrapper?.setValue(this.reverseMapValue(value)),
		});

		this.inputSignal.registerListener({
			callback: () => this.updatePresentation(),
		});

		const bindTarget = this.mountable.getBindTarget();

		if (bindTarget) {
			this.metadataSubscription = this.mountable.mb.metadataManager.subscribe(
				this.mountable.getUuid(),
				{ set: value => this.receiveValue(value) },
				bindTarget,
				() => this.mountable.unmount(),
			);
		}

		this.svelteWrapper.mount(targetEl, this.reverseMapValue(this.getValue()), this.getMountArgs());
		this.updatePresentation();
	}

	protected onUnmount(): void {
		if (this.mountTarget) {
			this.mountTarget.inert = false;
		}
		this.mountTarget = undefined;
		this.status?.remove();
		this.status = undefined;
		this.storedValue = undefined;

		this.inputSignal?.unregisterAllListeners();
		this.metadataSubscription?.unsubscribe();
		this.svelteWrapper?.unmount();
		this.inputSignal = undefined;
		this.metadataSubscription = undefined;
		this.svelteWrapper = undefined;
	}
}
