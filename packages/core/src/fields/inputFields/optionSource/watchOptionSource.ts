import type { OptionSourceInputFieldArgument } from 'meta-bind-core/src/fields/fieldArguments/inputFieldArguments/arguments/OptionSourceInputFieldArgument';
import type { InputFieldMountable } from 'meta-bind-core/src/fields/inputFields/InputFieldMountable';
import type { OptionSourceOption } from 'meta-bind-core/src/fields/inputFields/optionSource/OptionSourceTypes';
import type { MetadataSubscription } from 'meta-bind-core/src/metadata/MetadataSubscription';
import type { BindTargetDeclaration } from 'meta-bind-core/src/parsers/bindTargetParser/BindTargetDeclaration';
import { areObjectsEqual, getUUID } from 'meta-bind-core/src/utils/Utils';

// Property sources read the parent link before the linked property. Keep the parent
// subscribed while the linked note is missing so a new link can replace it.
export function watchOptionSource(
	field: InputFieldMountable,
	source: OptionSourceInputFieldArgument,
	onChange: (options: OptionSourceOption[]) => void,
): () => void {
	const { mb } = field;
	const subscriptions: MetadataSubscription[] = [];
	let cancelWait: (() => void) | undefined;

	function releaseFrom(index: number): void {
		cancelWait?.();
		cancelWait = undefined;
		for (const subscription of subscriptions.splice(index)) {
			if (!subscription.deleted) {
				subscription.unsubscribe();
			}
		}
	}

	function refresh(): void {
		const dependencies: BindTargetDeclaration[] = [];
		const options = mb.optionSourceResolver.resolve(mb, [source], undefined, {
			filePath: field.getFilePath(),
			scope: field.scope,
			onDependency: target => dependencies.push(target),
		});
		let shared = 0;
		while (
			shared < subscriptions.length &&
			areObjectsEqual(subscriptions[shared].bindTarget, dependencies[shared])
		) {
			shared++;
		}
		releaseFrom(shared);
		for (let index = shared; index < dependencies.length; index++) {
			const target = dependencies[index];
			// The initial synchronous notification precedes registration in subscriptions.
			const uuid = getUUID();
			const subscription = mb.metadataManager.subscribe(
				uuid,
				{
					set: () => {
						if (subscriptions[index]?.uuid === uuid) {
							refresh();
						}
					},
				},
				target,
				() => {
					if (subscriptions[index]?.uuid === uuid) {
						releaseFrom(index);
						cancelWait = mb.metadataManager.whenPathAvailable(target.storagePath, refresh);
						onChange([]);
					}
				},
			);
			subscriptions.push(subscription);
		}
		onChange(options);
	}

	refresh();
	return () => releaseFrom(0);
}
