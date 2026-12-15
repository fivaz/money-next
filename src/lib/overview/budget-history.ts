export type BudgetHistoryMonth = {
	month: string;
	available: number;
	spent: number;
	remaining: number;
};

/** Sum each displayed month's remaining amount, starting at the selected range. */
export function cumulativeBudgetRemaining(
	months: readonly Pick<BudgetHistoryMonth, 'remaining'>[],
) {
	let total = 0;
	return months.map(({ remaining }) => (total += remaining));
}

/** Use the same all-account totals as the Budgets page, including rollover. */
export async function fetchBudgetHistory(
	dates: readonly string[],
	fetchImpl: typeof fetch = fetch,
): Promise<BudgetHistoryMonth[]> {
	const result: BudgetHistoryMonth[] = new Array(dates.length);
	let next = 0;
	async function worker() {
		while (next < dates.length) {
			const index = next++;
			const date = dates[index];
			const query = `?asOf=${encodeURIComponent(date)}`;
			const [budgetResponse, spentResponse] = await Promise.all([
				fetchImpl(`/api/budgets/with-carry-over${query}`),
				fetchImpl(`/api/budgeted-spent${query}`),
			]);
			if (!budgetResponse.ok || !spentResponse.ok) throw new Error('Could not load budget history');
			const [budgets, spent]: [unknown, unknown] = await Promise.all([
				budgetResponse.json(),
				spentResponse.json(),
			]);
			if (
				!Array.isArray(budgets) ||
				budgets.some(
					(budget) =>
						!budget ||
						typeof budget !== 'object' ||
						!Number.isSafeInteger(budget.amount) ||
						typeof budget.isAccumulative !== 'boolean' ||
						(budget.isAccumulative && !Number.isSafeInteger(budget.accumulativeAmount)),
				) ||
				!Number.isSafeInteger(spent)
			)
				throw new Error('Invalid budget history');
			const available = budgets.reduce(
				(total, budget) =>
					total + budget.amount + (budget.isAccumulative ? budget.accumulativeAmount : 0),
				0,
			);
			const signedSpent = spent as number;
			result[index] = {
				month: date.slice(0, 7),
				available,
				spent: -signedSpent,
				remaining: available + signedSpent,
			};
		}
	}
	await Promise.all(Array.from({ length: Math.min(4, dates.length) }, () => worker()));
	return result;
}
