import { API } from 'meta-bind-core/src/api/API';
import type { TestComponents } from './TestPlugin';
import { TestMetaBind } from './TestPlugin';

export class TestAPI extends API<TestComponents> {
	constructor(mb: TestMetaBind) {
		super(mb);
	}
}
