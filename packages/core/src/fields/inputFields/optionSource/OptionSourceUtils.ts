import type { MBLiteral } from 'meta-bind-core/src/utils/Literal';

export function deduplicateOptions<T extends { value: MBLiteral }>(options: T[]): T[] {
	const seen = new Set<MBLiteral>();
	const deduplicated: T[] = [];

	for (const option of options) {
		const value = option.value;
		if (seen.has(value)) {
			continue;
		}
		seen.add(value);
		deduplicated.push(option);
	}

	return deduplicated;
}

export function pathIsOrIsInside(path: string, folder: string): boolean {
	const normalizedFolder = folder.replace(/\/$/, '');
	if (normalizedFolder === '') {
		return true;
	}
	return path === normalizedFolder || path.startsWith(`${normalizedFolder}/`);
}

export function normalizeTag(tag: string): string {
	const trimmedTag = tag.trim();
	return trimmedTag.startsWith('#') ? trimmedTag : `#${trimmedTag}`;
}

export function applySelectionChanges<T>(current: T[], added: T[], removed: T[]): T[] {
	const removedValues = new Set(removed);
	const updated = current.filter(value => !removedValues.has(value));
	const existing = new Set(updated);
	return updated.concat([...new Set(added)].filter(value => !existing.has(value)));
}

export function getFileName(path: string): string {
	return path.split('/').at(-1) ?? path;
}
