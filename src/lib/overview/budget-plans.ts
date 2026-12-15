import type { Budget } from '@/lib/budget/budget.model';
import type { BudgetTag } from '@/lib/budget-tags/budget-tags.model';

export type PlannedBudget = Pick<Budget, 'id' | 'name' | 'amount' | 'sortOrder'>;
export type MonthlyBudgetPlan = { month: string; budgets: PlannedBudget[] };

/** Fetch the dated amount for every month, including budgets inactive in the selected month. */
export async function fetchMonthlyBudgetPlans(
	months: readonly string[],
	fetchImpl: typeof fetch = fetch,
): Promise<MonthlyBudgetPlan[]> {
	const result: MonthlyBudgetPlan[] = new Array(months.length);
	let next = 0;
	async function worker() {
		while (next < months.length) {
			const index = next++;
			const month = months[index];
			const response = await fetchImpl(`/api/budgets?asOf=${encodeURIComponent(`${month}-01`)}`);
			if (!response.ok) throw new Error('Could not load monthly budget plans');
			const budgets: unknown = await response.json();
			if (
				!Array.isArray(budgets) ||
				budgets.some(
					(budget) =>
						!budget ||
						typeof budget !== 'object' ||
						!Number.isSafeInteger(budget.id) ||
						budget.id <= 0 ||
						typeof budget.name !== 'string' ||
						!Number.isSafeInteger(budget.amount) ||
						budget.amount < 0,
				)
			) {
				throw new Error('Invalid monthly budget plans');
			}
			if (new Set(budgets.map((budget) => budget.id)).size !== budgets.length)
				throw new Error('Duplicate monthly budget plans');
			result[index] = { month, budgets: budgets as PlannedBudget[] };
		}
	}
	await Promise.all(Array.from({ length: Math.min(4, months.length) }, () => worker()));
	return result;
}

/** Count visible budgets once, including budgets with more than one visible tag. */
export function visiblePlannedBudget(
	months: readonly MonthlyBudgetPlan[],
	tags: readonly Pick<BudgetTag, 'id' | 'budgetIds'>[],
	grouping: 'budget' | 'tag',
	hiddenSeries: readonly string[],
) {
	const hidden = new Set(hiddenSeries);
	const tagsByBudget = new Map<number, number[]>();
	for (const tag of tags)
		for (const budgetId of tag.budgetIds) {
			const ids = tagsByBudget.get(budgetId) ?? [];
			ids.push(tag.id);
			tagsByBudget.set(budgetId, ids);
		}
	const amounts = months.map(({ budgets }) =>
		budgets.reduce((total, budget) => {
			if (grouping === 'budget')
				return hidden.has(String(budget.id)) ? total : total + budget.amount;
			const matchingTags = tagsByBudget.get(budget.id) ?? [];
			const visible = matchingTags.length
				? matchingTags.some((tagId) => !hidden.has(`tag:${tagId}`))
				: !hidden.has(`budget:${budget.id}`);
			return visible ? total + budget.amount : total;
		}, 0),
	);
	return {
		amounts,
		average: amounts.length ? amounts.reduce((sum, amount) => sum + amount, 0) / amounts.length : 0,
	};
}
