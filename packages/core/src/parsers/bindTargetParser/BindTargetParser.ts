import type { MetaBind } from 'meta-bind-core/src';
import type { BindTargetScope } from 'meta-bind-core/src/metadata/BindTargetScope';
import type {
	BindTargetDeclaration,
	UnvalidatedBindTargetDeclaration,
} from 'meta-bind-core/src/parsers/bindTargetParser/BindTargetDeclaration';
import { BindTargetStorageType } from 'meta-bind-core/src/parsers/bindTargetParser/BindTargetDeclaration';
import { P_BindTarget } from 'meta-bind-core/src/parsers/nomParsers/BindTargetNomParsers';
import type { ParsingResultNode } from 'meta-bind-core/src/parsers/nomParsers/GeneralNomParsers';
import { toResultNode } from 'meta-bind-core/src/parsers/nomParsers/GeneralNomParsers';
import { ParsingValidationError, runParser } from 'meta-bind-core/src/parsers/ParsingError';
import { ErrorLevel, MetaBindInternalError } from 'meta-bind-core/src/utils/errors/MetaBindErrors';
import { PropAccess } from 'meta-bind-core/src/utils/prop/PropAccess';
import { PropPath } from 'meta-bind-core/src/utils/prop/PropPath';

export class BindTargetParser {
	mb: MetaBind;

	constructor(mb: MetaBind) {
		this.mb = mb;
	}

	fromString(declarationString: string): UnvalidatedBindTargetDeclaration {
		return runParser(P_BindTarget, declarationString);
	}

	fromStringAndValidate(bindTargetString: string, filePath: string, scope?: BindTargetScope): BindTargetDeclaration {
		return this.validate(bindTargetString, this.fromString(bindTargetString), filePath, scope);
	}

	fromExistingDeclaration(declaration: BindTargetDeclaration): UnvalidatedBindTargetDeclaration;
	fromExistingDeclaration(
		declaration: BindTargetDeclaration | undefined,
	): UnvalidatedBindTargetDeclaration | undefined;
	fromExistingDeclaration(
		declaration: BindTargetDeclaration | undefined,
	): UnvalidatedBindTargetDeclaration | undefined {
		if (declaration === undefined) {
			return undefined;
		}
		return {
			storageType: toResultNode(declaration.storageType),
			storagePath: toResultNode(declaration.storagePath),
			storageProp: declaration.storageProp.path.map(x => x.toUnvalidatedPropAccess()),
			listenToChildren: declaration.listenToChildren,
		};
	}

	validate(
		fullDeclaration: string | undefined,
		unvalidatedBindTargetDeclaration: UnvalidatedBindTargetDeclaration,
		filePath: string,
		scope?: BindTargetScope,
	): BindTargetDeclaration {
		// storage prop
		const storageProp = new PropPath(
			unvalidatedBindTargetDeclaration.storageProp.map(x => new PropAccess(x.type, x.prop.value)),
		);

		// storage type
		let storageType: string;
		if (unvalidatedBindTargetDeclaration.storageType === undefined) {
			storageType = this.mb.metadataManager.defaultSource;
		} else {
			storageType = this.validateStorageType(unvalidatedBindTargetDeclaration.storageType, fullDeclaration);
		}

		// storage path
		const hadStoragePath = unvalidatedBindTargetDeclaration.storagePath !== undefined;
		const storagePathToValidate: ParsingResultNode = unvalidatedBindTargetDeclaration.storagePath ?? {
			value: filePath,
		};

		const source = this.mb.metadataManager.getSource(storageType);
		if (source === undefined) {
			throw new MetaBindInternalError({
				errorLevel: ErrorLevel.CRITICAL,
				effect: 'can not validate bind target',
				cause: `Source '${storageType}' not found. But validation was successful. This should not happen.`,
				context: {
					fullDeclaration: fullDeclaration,
					sources: [...this.mb.metadataManager.sources.keys()],
				},
			});
		}

		const storagePath = source.validateStoragePath(storagePathToValidate, hadStoragePath, fullDeclaration, this);

		// construct bind target declaration
		const bindTargetDeclaration: BindTargetDeclaration = {
			storageType: storageType,
			storagePath: storagePath,
			storageProp: storageProp,
			listenToChildren: unvalidatedBindTargetDeclaration.listenToChildren,
		};

		// eslint-disable-next-line @typescript-eslint/no-unsafe-enum-comparison -- Source IDs can be custom strings; compare with the built-in scope source.
		if (source.id === BindTargetStorageType.SCOPE) {
			return this.resolveScope(bindTargetDeclaration, scope);
		} else {
			return bindTargetDeclaration;
		}
	}

	public resolveScope(bindTarget: BindTargetDeclaration, scope?: BindTargetScope): BindTargetDeclaration {
		if (scope === undefined) {
			throw new ParsingValidationError(
				ErrorLevel.ERROR,
				'Bind Target Scope Validator',
				'Failed to resolve bind target scope, no scope provided',
			);
		} else {
			bindTarget.storageType = scope.scope.storageType;
			bindTarget.storagePath = scope.scope.storagePath;
			bindTarget.storageProp = scope.scope.storageProp.concat(bindTarget.storageProp);
			return bindTarget;
		}
	}

	public validateStorageType(storageType: ParsingResultNode, fullDeclaration: string | undefined): string {
		for (const source of this.mb.metadataManager.iterateSources()) {
			if (source === storageType.value) {
				return source;
			}
		}

		throw new ParsingValidationError(
			ErrorLevel.ERROR,
			'Bind Target Validator',
			`Encountered invalid identifier. Expected token to be a storage type but received '${storageType?.value}'.`,
			fullDeclaration,
			storageType?.position,
		);
	}

	public validateStoragePathAsFilePath(
		storagePathResultNode: ParsingResultNode | undefined,
		fullDeclaration: string | undefined,
	): string {
		const storagePath = storagePathResultNode?.value;
		if (storagePath === undefined) {
			throw new ParsingValidationError(
				ErrorLevel.ERROR,
				'Bind Target Validator',
				`Failed to parse bind target. Bind target storage path is undefined.`,
				fullDeclaration,
				storagePathResultNode?.position,
			);
		}

		const filePath: string | undefined = this.mb.file.getPathByName(storagePath);

		if (filePath === undefined) {
			throw new ParsingValidationError(
				ErrorLevel.ERROR,
				'Bind Target Validator',
				`Failed to parse bind target. Bind target file path '${storagePath}' not found.`,
				fullDeclaration,
				storagePathResultNode?.position,
			);
		} else {
			return filePath;
		}
	}
}
