export type MonthlyBudgetAmount = { effectiveMonth: string; amount: number };

export function monthlyBudgetAmount(
	baseAmount: number,
	entries: MonthlyBudgetAmount[],
	month: string,
): number {
	return [...entries]
		.filter((entry) => entry.effectiveMonth.slice(0, 7) <= month.slice(0, 7))
		.sort((a, b) => a.effectiveMonth.localeCompare(b.effectiveMonth))
		.reduce((_, entry) => entry.amount, baseAmount);
}
