import type { MetaBindPluginSettings } from 'meta-bind-core/src/Settings';
import { DEFAULT_SETTINGS, normalizeFirstWeekday } from 'meta-bind-core/src/Settings';
import { areObjectsEqual } from 'meta-bind-core/src/utils/Utils';
import type { ObsAPI } from 'meta-bind-obsidian/src/ObsAPI';
import { ObsMetaBind } from 'meta-bind-obsidian/src/ObsMB';
import { Plugin } from 'obsidian';

import 'meta-bind-obsidian/src/styles.css';

export default class ObsMetaBindPlugin extends Plugin {
	mb!: ObsMetaBind;
	api!: ObsAPI;
	// @ts-expect-error -- loadSettings initializes this during onload; retain the existing emitted own field.
	settings: MetaBindPluginSettings;

	async onload(): Promise<void> {
		if (MB_DEBUG) {
			console.debug(`meta-bind | Main >> loading`);
		}
		if (MB_DEBUG) {
			// CI baseline: measure startup only in debug builds; paired with timeEnd below.
			console.time('meta-bind | Main >> load-time');
		}

		// settings
		await this.loadSettings();

		this.mb = new ObsMetaBind(this);
		this.api = this.mb.api;

		this.mb.updateInternalSettings(this.settings);

		if (MB_DEBUG) {
			// CI baseline: finish the debug-only startup timer started above.
			console.timeEnd('meta-bind | Main >> load-time');
		}
	}

	onunload(): void {
		this.mb.destroy();

		if (MB_DEBUG) {
			console.debug(`meta-bind | Main >> unload`);
		}
	}

	async loadSettings(): Promise<void> {
		if (MB_DEBUG) {
			console.debug(`meta-bind | Main >> loading settings`);
		}

		const loadedSettings = ((await this.loadData()) ?? {}) as Partial<MetaBindPluginSettings>;

		if (typeof loadedSettings === 'object' && loadedSettings != null) {
			// @ts-expect-error TS2339 remove old config field
			delete loadedSettings.inputTemplates;
			// @ts-expect-error TS2339 remove old config field
			delete loadedSettings.useUsDateInputOrder;

			loadedSettings.firstWeekday = normalizeFirstWeekday(loadedSettings.firstWeekday);
		}

		this.settings = Object.assign({}, DEFAULT_SETTINGS, loadedSettings);

		if (!areObjectsEqual(loadedSettings, this.settings)) {
			await this.saveSettings();
		}
	}

	async saveSettings(): Promise<void> {
		if (MB_DEBUG) {
			console.debug(`meta-bind | Main >> settings save`);
		}

		await this.saveData(this.settings);
	}

	async onExternalSettingsChange(): Promise<void> {
		await this.loadSettings();
		this.mb.updateInternalSettings(this.settings);
	}
}
