export type OverviewTransaction = {
	amount: number;
	destination: unknown | null;
	budget: { id: number; name: string } | null;
};

export type OverviewMonth = {
	month: string;
	income: number;
	expense: number;
	delta: number;
	budgets: Record<string, number>;
};

export type BudgetCategory = { id: string; name: string };

/** Monthly endpoints already expand recurring transactions for their applicable months. */
export function summarizeMonths(data: { month: string; transactions: OverviewTransaction[] }[]): {
	months: OverviewMonth[];
	categories: BudgetCategory[];
} {
	const categories = new Map<string, string>();
	const months = data.map(({ month, transactions }) => {
		let income = 0;
		let expense = 0;
		const budgets: Record<string, number> = {};
		for (const transaction of transactions) {
			// Transfers move money between accounts and are neither spending nor income.
			if (transaction.destination) continue;
			if (transaction.amount > 0) income += transaction.amount;
			if (transaction.amount < 0) {
				const amount = -transaction.amount;
				expense += amount;
				const key = transaction.budget ? String(transaction.budget.id) : 'unbudgeted';
				categories.set(key, transaction.budget?.name || 'No budget');
				budgets[key] = (budgets[key] || 0) + amount;
			}
		}
		return { month, income, expense, delta: income - expense, budgets };
	});
	return { months, categories: [...categories].map(([id, name]) => ({ id, name })) };
}

/** Return each month and its query cutoff, ending on the user's selected day. */
export function overviewMonths(asOf: string, count = 12): { month: string; cutoff: string }[] {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(asOf)) throw new Error('Invalid overview date');
	const date = new Date(`${asOf}T00:00:00Z`);
	if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== asOf) {
		throw new Error('Invalid overview date');
	}
	return Array.from({ length: count }, (_, index) => {
		const offset = count - 1 - index;
		const first = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() - offset, 1));
		const end = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0));
		return {
			month: first.toISOString().slice(0, 7),
			cutoff: offset === 0 ? asOf : end.toISOString().slice(0, 10),
		};
	});
}
