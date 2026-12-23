import type { ButtonConfig } from 'meta-bind-core/src/config/ButtonConfig';

export const monthNames = [
	'January',
	'February',
	'March',
	'April',
	'May',
	'June',
	'July',
	'August',
	'September',
	'October',
	'November',
	'December',
];

export interface Weekday {
	index: number;
	name: string;
	shortName: string;
}

export const weekdays: Weekday[] = [
	{
		index: 0,
		name: 'Sunday',
		shortName: 'Su',
	},
	{
		index: 1,
		name: 'Monday',
		shortName: 'Mo',
	},
	{
		index: 2,
		name: 'Tuesday',
		shortName: 'Tu',
	},
	{
		index: 3,
		name: 'Wednesday',
		shortName: 'We',
	},
	{
		index: 4,
		name: 'Thursday',
		shortName: 'Th',
	},
	{
		index: 5,
		name: 'Friday',
		shortName: 'Fr',
	},
	{
		index: 6,
		name: 'Saturday',
		shortName: 'Sa',
	},
];

export function getWeekdayByName(name: string): Weekday {
	return weekdays.find(weekday => weekday.name === name) ?? weekdays[1];
}

export function normalizeFirstWeekday(firstWeekday: unknown): string {
	if (typeof firstWeekday === 'string') {
		return getWeekdayByName(firstWeekday).name;
	}

	if (typeof firstWeekday === 'number') {
		return (weekdays.find(weekday => weekday.index === firstWeekday) ?? weekdays[1]).name;
	}

	if (typeof firstWeekday === 'object' && firstWeekday !== null && 'name' in firstWeekday) {
		const name = firstWeekday.name;
		if (typeof name === 'string') {
			return getWeekdayByName(name).name;
		}
	}

	return weekdays[1].name;
}

export interface MetaBindPluginSettings {
	devMode: boolean;
	ignoreCodeBlockRestrictions: boolean;
	preferredDateFormat: string;
	firstWeekday: string;
	syncInterval: number;
	enableJs: boolean;
	viewFieldDisplayNullAsEmpty: boolean;
	enableSyntaxHighlighting: boolean;
	enableEditorRightClickMenu: boolean;
	preferPlainInputFields: boolean;

	inputFieldTemplates: InputFieldTemplate[];
	buttonTemplates: ButtonConfig[];
	excludedFolders: string[];
}

export interface InputFieldTemplate {
	name: string;
	declaration: string;
}

export const DEFAULT_SETTINGS: MetaBindPluginSettings = {
	devMode: false,
	ignoreCodeBlockRestrictions: false,
	preferredDateFormat: 'YYYY-MM-DD',
	firstWeekday: weekdays[1].name,
	syncInterval: 200,
	enableJs: false,
	viewFieldDisplayNullAsEmpty: false,
	enableSyntaxHighlighting: true,
	enableEditorRightClickMenu: true,
	preferPlainInputFields: false,

	inputFieldTemplates: [],
	buttonTemplates: [],
	excludedFolders: ['templates'],
};

export const MIN_SYNC_INTERVAL = 50;
export const MAX_SYNC_INTERVAL = 1000;
