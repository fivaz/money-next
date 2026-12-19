/** Match names regardless of whether words are separated by spaces or hyphens. */
export function filterIconNames(names: readonly string[], query: string): string[] {
	const terms = query.toLowerCase().trim().replace(/[-_]+/g, ' ').split(/\s+/).filter(Boolean);
	if (!terms.length) return [...names];
	return names.filter((name) => {
		const searchable = name.toLowerCase().replace(/[-_]+/g, ' ');
		return terms.every((term) => searchable.includes(term));
	});
}
