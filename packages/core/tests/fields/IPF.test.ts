import { afterEach, beforeEach, describe, expect, setSystemTime, spyOn, test } from 'bun:test';
import { RenderChildType } from 'meta-bind-core/src/config/APIConfigs';
import type { InputFieldMountable } from 'meta-bind-core/src/fields/inputFields/InputFieldMountable';
import { METADATA_CACHE_EXTERNAL_WRITE_LOCK_DURATION } from 'meta-bind-core/src/metadata/MetadataManager';
import { BindTargetStorageType } from 'meta-bind-core/src/parsers/bindTargetParser/BindTargetDeclaration';
import type { MBExtendedLiteral } from 'meta-bind-core/src/utils/Literal';
import { TEST_FILE_PATH, TestMetaBind } from '../__mocks__/TestPlugin';

interface FieldBinding {
	getValue(): unknown;
	setValue(value: MBExtendedLiteral): void;
}

interface FieldCase {
	fields: string[];
	fallback: unknown;
	values: [MBExtendedLiteral, MBExtendedLiteral, ...MBExtendedLiteral[]];
	conversions?: [unknown, unknown][];
	invalid?: unknown[];
}

const textConversions: [unknown, unknown][] = [
	[123, '123'],
	[-123, '-123'],
	[123.456, '123.456'],
	[-123.456, '-123.456'],
	[true, 'true'],
	[false, 'false'],
];
const numberConversions: [unknown, unknown][] = [
	['0', 0],
	['1', 1],
	['5', 5],
	['100', 100],
];
const options = '(option(a), option(b), option(c))';
const today = '2024-06-09';

const cases: FieldCase[] = [
	{ fields: ['toggle'], fallback: false, values: [true, false], invalid: [0, 2, '', 'string', null, [1]] },
	{
		fields: ['slider', 'progressBar'],
		fallback: 0,
		values: [5, 0, 1, 100],
		conversions: numberConversions,
		invalid: [-1, '', 'string', null, [1]],
	},
	{
		fields: ['number'],
		fallback: null,
		values: [-1, 0, 1, 5, 100],
		conversions: [['-1', -1], ...numberConversions],
		invalid: ['', 'string', null, [1]],
	},
	{
		fields: ['text', 'textArea', 'editor'],
		fallback: '',
		values: ['string', ''],
		conversions: textConversions,
		invalid: [null, [1]],
	},
	{
		fields: ['select', 'inlineSelect', 'suggester'].map(field => field + options),
		fallback: null,
		values: ['a', 'b', 'c', 'string', ''],
		invalid: [null],
	},
	{
		fields: [
			'list',
			'inlineList',
			'inlineListSuggester',
			...['multiSelect', 'listSuggester', 'inlineListSuggester'].map(field => field + options),
		],
		fallback: [],
		values: [['a', 'b'], ['c'], ['c', 'b', 'a'], []],
		conversions: [
			['string', ['string']],
			['', ['']],
		],
		invalid: [null],
	},
	{
		fields: ['datePicker'],
		fallback: today,
		values: ['2021-01-01', '2021-01-02', null],
		invalid: [[1], '', 'string', 123, -123],
	},
	{
		fields: ['date', 'dateTime'],
		fallback: today,
		values: ['string', ''],
		conversions: [...textConversions, [null, '']],
		invalid: [[1]],
	},
	{
		fields: ['time'],
		fallback: '00:00',
		values: ['12:34', '', 'string'],
		conversions: [...textConversions, [null, '']],
		invalid: [[1]],
	},
];

describe('input field bindings', () => {
	let mb: TestMetaBind;
	const mounted: InputFieldMountable[] = [];

	beforeEach(() => {
		setSystemTime(new Date(2024, 5, 9, 12));
		mb = new TestMetaBind();
	});

	afterEach(() => {
		setSystemTime();
		for (const mountable of mounted.splice(0)) {
			mountable.unmount();
		}
	});

	function mount(field: string, key = 'value'): FieldBinding {
		const mountable = mb.api.createInputFieldMountable(TEST_FILE_PATH, {
			declaration: `INPUT[${field}:${key}]`,
			renderChildType: RenderChildType.BLOCK,
		});
		mountable.mount(document.createElement('div'));
		mounted.push(mountable);
		if (!mountable.inputField) {
			throw new Error(`Failed to mount ${field}`);
		}
		return mountable.inputField;
	}

	function externalUpdate(value: unknown): void {
		const source = mb.metadataManager.getSource(BindTargetStorageType.FRONTMATTER)!;
		mb.metadataManager.onExternalUpdate(source, TEST_FILE_PATH, { value });
	}

	for (const { fields, fallback, values, conversions = [], invalid = [] } of cases) {
		for (const field of fields) {
			describe(field, () => {
				const readings = [
					...values.map(value => [value, value]),
					...conversions,
					...[undefined, { nested: true }, ...invalid].map(value => [value, fallback]),
				];
				for (const [raw, expected] of readings) {
					test(`reads ${JSON.stringify(raw)} as ${JSON.stringify(expected)} on update and mount`, () => {
						const write = spyOn(mb.metadataManager, 'write');
						const existing = mount(field);
						if (raw === undefined) {
							expect(existing.getValue()).toEqual(fallback);
						}
						// Start from a distinct value so an ignored reset cannot pass.
						externalUpdate(values[0] === expected ? values[1] : values[0]);
						externalUpdate(raw);
						expect(existing.getValue()).toEqual(expected);
						expect(mount(field).getValue()).toEqual(expected);
						expect(write).not.toHaveBeenCalled();
					});
				}

				for (const value of values) {
					test(`shares the edit ${JSON.stringify(value)} with a second field in one write`, () => {
						const first = mount(field);
						const second = mount(field);
						const write = spyOn(mb.metadataManager, 'write');
						first.setValue(value);
						expect(first.getValue()).toEqual(value);
						expect(second.getValue()).toEqual(value);
						expect(mb.getCacheMetadata()?.value).toEqual(value);
						expect(write).toHaveBeenCalledTimes(1);
					});
				}

				test('both fields prefer a local edit until the external write lock expires', async () => {
					const first = mount(field);
					const second = mount(field);
					const [local, remote] = values;
					externalUpdate(remote);
					first.setValue(local);
					externalUpdate(remote);
					expect([first.getValue(), second.getValue(), mb.getCacheMetadata()?.value]).toEqual([
						local,
						local,
						local,
					]);

					for (let i = 0; i < METADATA_CACHE_EXTERNAL_WRITE_LOCK_DURATION; i++) {
						await mb.metadataManager.cycle();
					}
					externalUpdate(remote);
					expect([first.getValue(), second.getValue(), mb.getCacheMetadata()?.value]).toEqual([
						remote,
						remote,
						remote,
					]);
				});
			});
		}
	}

	test('editing one property preserves a sibling binding in the same note', () => {
		const title = mount('text', 'title');
		const author = mount('text', 'author');
		author.setValue('Ada');
		title.setValue('Notes');
		expect(author.getValue()).toBe('Ada');
		expect(mb.getCacheMetadata()).toEqual({ author: 'Ada', title: 'Notes' });
	});
});
