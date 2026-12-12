/** Positions within each statement date, including unselected and duplicate rows.
 * Keeping those positions means a later partial import uses the same timestamps. */
export function statementPositions(
	rows: { date: string; isExchange: boolean }[],
): (number | null)[] {
	const nextPosition = new Map<string, number>();
	return rows.map((row) => {
		if (row.isExchange) return null;
		const position = nextPosition.get(row.date) ?? 0;
		nextPosition.set(row.date, position + 1);
		return position;
	});
}
