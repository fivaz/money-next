export type OverviewTransaction = {
	amount: number;
	isPaid: boolean;
	date: string;
	referenceDate: string | null;
	spreadStart: string | null;
	spreadEnd: string | null;
	account: { id: number };
	destination: { id: number } | null;
	budget: { id: number; name: string } | null;
	allocations?: {
		budget: { id: number; name: string } | null;
		amount: number;
		referenceDate?: string | null;
	}[];
};

export type OverviewMonth = {
	month: string;
	income: number;
	expense: number;
	delta: number;
	budgets: Record<string, number>;
};
export type OverviewPeriod = { month: string; cutoff: string; end: string };
export type BudgetCategory = { id: string; name: string };

/** Calculate cash-flow dates and budget dates independently, in the user's timezone. */
export function summarizeMonths(
	transactions: OverviewTransaction[],
	periods: OverviewPeriod[],
	timezone: string,
	accountId?: number,
	combinedAccountIds?: readonly number[],
): { months: OverviewMonth[]; budgetMonths: OverviewMonth[]; categories: BudgetCategory[] } {
	const categories = new Map<string, string>();
	const formatter = new Intl.DateTimeFormat('en-CA', {
		timeZone: timezone,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
	});
	const dates = new Map(
		transactions.map((transaction) => [transaction, formatter.format(new Date(transaction.date))]),
	);
	const combined = combinedAccountIds ? new Set(combinedAccountIds) : undefined;
	const eligible = transactions.filter((transaction) => {
		if (accountId !== undefined)
			return transaction.account.id === accountId || transaction.destination?.id === accountId;
		if (!combined) return !transaction.destination;
		const from = combined.has(transaction.account.id);
		const to = transaction.destination ? combined.has(transaction.destination.id) : false;
		return transaction.destination ? from !== to : from;
	});
	const amountForAccount = (transaction: OverviewTransaction) => {
		if (!transaction.destination) return transaction.amount;
		if (accountId === undefined)
			return combined?.has(transaction.destination.id)
				? Math.abs(transaction.amount)
				: -Math.abs(transaction.amount);
		if (transaction.account.id === accountId && transaction.destination.id === accountId) return 0;
		return transaction.destination.id === accountId
			? Math.abs(transaction.amount)
			: -Math.abs(transaction.amount);
	};
	const months = periods.map(({ month, cutoff }) => {
		let income = 0,
			expense = 0;
		for (const transaction of eligible) {
			if (!occursInPeriod(transaction, month, cutoff, dates.get(transaction)!)) continue;
			const amount = amountForAccount(transaction);
			if (amount > 0) income += amount;
			if (amount < 0) expense -= amount;
		}
		return { month, income, expense, delta: income - expense, budgets: {} };
	});
	const budgetMonths = periods.map(({ month, end }) => {
		const netByBudget: Record<string, number> = {};
		const names = new Map<string, string>();
		let income = 0;
		for (const transaction of eligible) {
			if (!transaction.isPaid) continue;
			const amount = amountForAccount(transaction);
			if (amount > 0 && occursInPeriod(transaction, month, end, dates.get(transaction)!))
				income += amount;
			// Incoming transfers are income for this account, not refunds to the sender's budgets.
			if (transaction.destination && amount >= 0) continue;
			const hasAllocations = (transaction.allocations?.length ?? 0) > 1;
			if (hasAllocations) {
				for (const allocation of transaction.allocations!) {
					// Older split responses inherited the parent reference date.
					const reference = allocation.referenceDate ?? transaction.referenceDate;
					const inMonth = reference
						? reference.slice(0, 7) === month
						: occursInPeriod(transaction, month, end, dates.get(transaction)!);
					if (!inMonth || (!allocation.budget && amount >= 0)) continue;
					const key = allocation.budget ? String(allocation.budget.id) : 'unbudgeted';
					names.set(key, allocation.budget?.name || 'No budget');
					netByBudget[key] = (netByBudget[key] || 0) + Math.sign(amount) * allocation.amount;
				}
			} else {
				if (!transaction.budget && amount >= 0) continue;
				const inMonth =
					transaction.budget && transaction.referenceDate
						? transaction.referenceDate.slice(0, 7) === month
						: occursInPeriod(transaction, month, end, dates.get(transaction)!);
				if (!inMonth) continue;
				const key = transaction.budget ? String(transaction.budget.id) : 'unbudgeted';
				names.set(key, transaction.budget?.name || 'No budget');
				netByBudget[key] = (netByBudget[key] || 0) + amount;
			}
		}
		const budgets: Record<string, number> = {};
		let expense = 0;
		for (const [key, net] of Object.entries(netByBudget)) {
			if (net >= 0) continue;
			budgets[key] = -net;
			expense -= net;
			categories.set(key, names.get(key)!);
		}
		return { month, income, expense, delta: income - expense, budgets };
	});
	return { months, budgetMonths, categories: [...categories].map(([id, name]) => ({ id, name })) };
}

function occursInPeriod(
	transaction: OverviewTransaction,
	month: string,
	cutoff: string,
	localDate: string,
) {
	const start = `${month}-01`;
	if (transaction.spreadStart && transaction.spreadEnd) {
		return transaction.spreadStart <= cutoff && transaction.spreadEnd >= start;
	}
	return localDate >= start && localDate <= cutoff;
}

/** Return each month and its query cutoff, ending on the user's selected day. */
export function overviewMonths(asOf: string, count = 12): OverviewPeriod[] {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(asOf)) throw new Error('Invalid overview date');
	const date = new Date(`${asOf}T00:00:00Z`);
	if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== asOf)
		throw new Error('Invalid overview date');
	return Array.from({ length: count }, (_, index) => {
		const offset = count - 1 - index;
		const first = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() - offset, 1));
		const end = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0))
			.toISOString()
			.slice(0, 10);
		return { month: first.toISOString().slice(0, 7), cutoff: offset === 0 ? asOf : end, end };
	});
}

/** Percentages are of income even when total expenses exceed it. */
export function incomeBreakdown(
	income: number,
	expenses: { id: string; name: string; amount: number }[],
) {
	const spending = expenses.reduce((sum, item) => sum + item.amount, 0);
	const remaining = Math.max(0, income - spending);
	return {
		income,
		spending,
		remaining,
		overspent: Math.max(0, spending - income),
		items: expenses.map((item) => ({
			...item,
			percentage: income > 0 ? (item.amount / income) * 100 : null,
		})),
	};
}

/** Budget allocation is always based on one complete reference month. */
export function incomeBreakdownForMonth(
	summary: ReturnType<typeof summarizeMonths>,
	month: string,
) {
	const selected = summary.budgetMonths.find((item) => item.month === month);
	return incomeBreakdown(
		selected?.income ?? 0,
		summary.categories
			.filter((category) => (selected?.budgets[category.id] ?? 0) > 0)
			.map((category) => ({ ...category, amount: selected!.budgets[category.id] })),
	);
}

/** A budget may belong to multiple tags; unassigned and unbudgeted spending appears once under Untagged. */
export function spendingByTag(
	months: OverviewMonth[],
	tags: { id: number; name: string; color: string; budgetIds: number[] }[],
) {
	const groups = tags.map((tag) => ({ id: String(tag.id), name: tag.name, color: tag.color }));
	const grouped = months.map((month) => {
		const amounts: Record<string, number> = {};
		for (const [budgetId, amount] of Object.entries(month.budgets)) {
			const matches = tags.filter((tag) => tag.budgetIds.includes(Number(budgetId)));
			if (!matches.length) amounts.untagged = (amounts.untagged || 0) + amount;
			for (const tag of matches) amounts[String(tag.id)] = (amounts[String(tag.id)] || 0) + amount;
		}
		return { month: month.month, amounts };
	});
	if (grouped.some((month) => month.amounts.untagged))
		groups.push({ id: 'untagged', name: 'Untagged', color: '#000000' });
	return {
		groups: groups.filter((group) => grouped.some((month) => month.amounts[group.id])),
		months: grouped,
	};
}
