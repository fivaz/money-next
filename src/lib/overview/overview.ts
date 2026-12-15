export type OverviewTransaction = {
	amount: number;
	tagIds?: number[];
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
export type BudgetContribution = {
	budgetId: string;
	budgetName: string;
	amount: number;
	tagIds: number[];
};
export type MonthlyBudgetContributions = { month: string; items: BudgetContribution[] };

/** Summarize account movements and budget contributions in the user's timezone. */
export function summarizeMonths(
	transactions: OverviewTransaction[],
	periods: OverviewPeriod[],
	timezone: string,
	accountId?: number,
	combinedAccountIds?: readonly number[],
	movementDate: 'transaction' | 'reference' = 'transaction',
): {
	months: OverviewMonth[];
	activeMonths: string[];
	budgetMonths: OverviewMonth[];
	categories: BudgetCategory[];
	budgetContributions: MonthlyBudgetContributions[];
} {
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
	const activeMonths: string[] = [];
	const months = periods.map(({ month, cutoff }) => {
		let income = 0,
			expense = 0,
			hasTransactions = false;
		for (const transaction of eligible) {
			const accountAmount = amountForAccount(transaction);
			const addMovement = (amount: number) => {
				hasTransactions = true;
				if (amount > 0) income += amount;
				if (amount < 0) expense -= amount;
			};
			const occurs = (reference: string | null | undefined) =>
				reference
					? reference >= `${month}-01` && reference <= cutoff
					: occursInPeriod(transaction, month, cutoff, dates.get(transaction)!);
			if (movementDate === 'reference' && (transaction.allocations?.length ?? 0) > 1) {
				for (const part of transaction.allocations!) {
					if (occurs(part.referenceDate || transaction.referenceDate))
						addMovement(Math.sign(accountAmount) * part.amount);
				}
			} else if (occurs(movementDate === 'reference' ? transaction.referenceDate : null)) {
				addMovement(accountAmount);
			}
		}
		if (hasTransactions) activeMonths.push(month);
		return { month, income, expense, delta: income - expense, budgets: {} };
	});
	const budgetContributions: MonthlyBudgetContributions[] = [];
	const budgetMonths = periods.map(({ month, end }) => {
		const contributions: BudgetContribution[] = [];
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
					const value = Math.sign(amount) * allocation.amount;
					netByBudget[key] = (netByBudget[key] || 0) + value;
					contributions.push({
						budgetId: key,
						budgetName: allocation.budget?.name || 'No budget',
						amount: value,
						tagIds: transaction.tagIds ?? [],
					});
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
				contributions.push({
					budgetId: key,
					budgetName: transaction.budget?.name || 'No budget',
					amount,
					tagIds: transaction.tagIds ?? [],
				});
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
		budgetContributions.push({ month, items: contributions });
		return { month, income, expense, delta: income - expense, budgets };
	});
	return {
		months,
		activeMonths,
		budgetMonths,
		categories: [...categories].map(([id, name]) => ({ id, name })),
		budgetContributions,
	};
}

/** Paid cash movements through the visible period, matching the dated account balance. */
export function paidBalanceMovementTotals(
	transactions: OverviewTransaction[],
	periods: OverviewPeriod[],
	timezone: string,
	accountId?: number,
	combinedAccountIds?: readonly number[],
): { incoming: number; outgoing: number } {
	const { months } = summarizeMonths(
		transactions.filter((transaction) => transaction.isPaid),
		periods,
		timezone,
		accountId,
		combinedAccountIds,
	);
	return months.reduce(
		(totals, month) => ({
			incoming: totals.incoming + month.income,
			outgoing: totals.outgoing + month.expense,
		}),
		{ incoming: 0, outgoing: 0 },
	);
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

/** Combine budget and transaction tags once per contribution, keeping untagged budgets separate. */
export function spendingByTag(
	months: MonthlyBudgetContributions[],
	tags: { id: number; name: string; color: string; budgetIds: number[] }[],
) {
	const groups = tags.map((tag) => ({
		id: `tag:${tag.id}`,
		name: tag.name,
		color: tag.color,
		kind: 'tag' as const,
	}));
	const validTags = new Set(tags.map((tag) => tag.id));
	const budgetTags = new Map<number, number[]>();
	for (const tag of tags)
		for (const budgetId of tag.budgetIds) {
			const ids = budgetTags.get(budgetId) ?? [];
			ids.push(tag.id);
			budgetTags.set(budgetId, ids);
		}
	const untagged = new Map<string, { id: string; name: string; color: string; kind: 'budget' }>();
	const grouped = months.map(({ month, items }) => {
		const net: Record<string, number> = {};
		for (const item of items) {
			const assigned = new Set([
				...(budgetTags.get(Number(item.budgetId)) ?? []),
				...item.tagIds.filter((id) => validTags.has(id)),
			]);
			if (!assigned.size) {
				const id = `budget:${item.budgetId}`;
				untagged.set(id, { id, name: item.budgetName, color: '', kind: 'budget' });
				net[id] = (net[id] || 0) + item.amount;
			}
			for (const tagId of assigned) {
				const id = `tag:${tagId}`;
				net[id] = (net[id] || 0) + item.amount;
			}
		}
		const amounts: Record<string, number> = {};
		for (const [id, amount] of Object.entries(net)) if (amount < 0) amounts[id] = -amount;
		return { month, amounts };
	});
	return {
		groups: [...groups, ...untagged.values()].filter((group) =>
			grouped.some((month) => month.amounts[group.id]),
		),
		months: grouped,
	};
}

const spendingColors = [
	'#d97706',
	'#0d9488',
	'#8b5cf6',
	'#e11d48',
	'#0284c7',
	'#65a30d',
	'#c026d3',
	'#ea580c',
	'#4f46e5',
	'#0f766e',
	'#a16207',
	'#be185d',
	'#0369a1',
	'#4d7c0f',
	'#7e22ce',
	'#b45309',
	'#be123c',
	'#1d4ed8',
	'#15803d',
	'#9333ea',
];

/** Keep every series a different color, reserving black for transactions without a budget. */
export function distinctSpendingColors(groups: { id: string; color?: string }[]): string[] {
	const used = new Set(['#000000']);
	let candidate = 0;
	return groups.map((group) => {
		if (group.id === 'unbudgeted' || group.id === 'budget:unbudgeted') return '#000000';
		const preferred = group.color?.toLowerCase();
		if (preferred && /^#[0-9a-f]{6}$/.test(preferred) && !used.has(preferred)) {
			used.add(preferred);
			return preferred;
		}
		let color: string;
		do {
			if (candidate < spendingColors.length) color = spendingColors[candidate];
			else {
				// Golden-angle hues spread new colors around the wheel instead of repeating a short palette.
				const hue = (candidate * 137.508) % 360;
				const saturation = candidate % 2 ? 0.72 : 0.88;
				const lightness = [0.38, 0.48, 0.58][Math.floor(candidate / 2) % 3];
				const channel = (n: number) => {
					const k = (n + hue / 30) % 12;
					const a = saturation * Math.min(lightness, 1 - lightness);
					return Math.round(255 * (lightness - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))))
						.toString(16)
						.padStart(2, '0');
				};
				color = `#${channel(0)}${channel(8)}${channel(4)}`;
			}
			candidate++;
		} while (used.has(color));
		used.add(color);
		return color;
	});
}
