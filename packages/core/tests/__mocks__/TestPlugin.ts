import { MetadataManager } from 'meta-bind-core/src/metadata/MetadataManager';
import type { MetaBindPluginSettings } from 'meta-bind-core/src/Settings';
import { DEFAULT_SETTINGS } from 'meta-bind-core/src/Settings';
import {
	GlobalMetadataSource,
	InternalMetadataSource,
	ScopeMetadataSource,
} from 'meta-bind-core/src/metadata/InternalMetadataSources';
import { BindTargetStorageType } from 'meta-bind-core/src/parsers/bindTargetParser/BindTargetDeclaration';
import { setFirstWeekday } from 'meta-bind-core/src/utils/DatePickerUtils';
import { TestAPI } from './TestAPI';
import { TestInternalAPI } from './TestInternalAPI';
import type { Metadata } from 'meta-bind-core/src/metadata/MetadataSource';
import { MountableManager } from 'meta-bind-core/src/MountableManager';
import { MetaBind } from 'meta-bind-core/src';
import { DomHelpers } from 'meta-bind-core/src/api/DomHelpers';
import { TestFileAPI } from './TestFileAPI';

class TestDomHelpers extends DomHelpers {
	override get activeDocument(): Document {
		return document;
	}
}

export const TEST_FILE_PATH = 'test/file.md';

export interface TestComponents {
	api: TestAPI;
	internal: TestInternalAPI;
	file: TestFileAPI;
}

export class TestMetaBind extends MetaBind<TestComponents> {
	public settings: MetaBindPluginSettings;

	constructor() {
		super();
		this.domHelpers = new TestDomHelpers();

		this.setComponents({
			api: new TestAPI(this),
			internal: new TestInternalAPI(this),
			file: new TestFileAPI(this),
		});

		this.metadataManager = new MetadataManager();
		this.setUpMetadataManager();

		this.mountableManager = new MountableManager();

		this.settings = structuredClone(DEFAULT_SETTINGS);
		this.settings.enableJs = true;

		setFirstWeekday(this.settings.firstWeekday);
	}

	getSettings(): MetaBindPluginSettings {
		return this.settings;
	}

	saveSettings(settings: MetaBindPluginSettings): void {
		this.settings = settings;
	}

	setUpMetadataManager(): void {
		this.metadataManager.registerSource(
			new InternalMetadataSource(BindTargetStorageType.FRONTMATTER, this.metadataManager),
		);
		this.metadataManager.registerSource(
			new InternalMetadataSource(BindTargetStorageType.MEMORY, this.metadataManager),
		);
		this.metadataManager.registerSource(
			new GlobalMetadataSource(BindTargetStorageType.GLOBAL_MEMORY, this.metadataManager),
		);
		this.metadataManager.registerSource(new ScopeMetadataSource(BindTargetStorageType.SCOPE, this.metadataManager));

		this.metadataManager.setDefaultSource(BindTargetStorageType.FRONTMATTER);
	}

	getCacheMetadata(filePath?: string): Metadata | undefined {
		const source = this.metadataManager.getSource(BindTargetStorageType.FRONTMATTER);
		if (!source) {
			throw new Error('source not found');
		}
		const cacheItem = source.getCacheItemForStoragePath(filePath ?? TEST_FILE_PATH);
		if (!cacheItem) {
			throw new Error('cache item not found');
		}

		return source.readEntireCacheItem(cacheItem);
	}
}
