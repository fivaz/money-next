export type SplitPart = { budget: { id: number } | null; amount: number };

export function validateSplit(amount: number, parts: SplitPart[]): string | null {
	if (!Number.isSafeInteger(amount) || amount === 0) return 'Enter a valid transaction amount.';
	if (parts.length < 2) return 'Add at least two transactions.';
	if (parts.some((part) => !Number.isSafeInteger(part.amount) || part.amount <= 0))
		return 'Enter an amount for each transaction.';
	const remaining = Math.abs(amount) - parts.reduce((sum, part) => sum + part.amount, 0);
	if (remaining > 0) return `CHF ${(remaining / 100).toFixed(2)} left to allocate.`;
	if (remaining < 0) return `CHF ${(Math.abs(remaining) / 100).toFixed(2)} over the total.`;
	return null;
}

export function splitEvenly(amount: number, count: number): number[] {
	const total = Math.abs(amount);
	if (!Number.isSafeInteger(total) || total === 0 || count < 1) return [];
	const base = Math.floor(total / count),
		remainder = total % count;
	return Array.from({ length: count }, (_, index) => base + (index < remainder ? 1 : 0));
}

/** Whether a child belongs to the selected budget month. */
export function partInMonth(
	part: { referenceDate?: string | null },
	parent: {
		date: string;
		referenceDate?: string | null;
		spreadStart?: string | null;
		spreadEnd?: string | null;
	},
	asOf: string,
): boolean {
	const month = asOf.slice(0, 7);
	// Missing field supports older split responses; an explicitly empty child date uses the transaction date.
	const reference = part.referenceDate ?? parent.referenceDate;
	if (reference) return reference.slice(0, 7) === month;
	if (parent.spreadStart && parent.spreadEnd) {
		return parent.spreadStart.slice(0, 7) <= month && parent.spreadEnd.slice(0, 7) >= month;
	}
	const date = new Date(parent.date);
	if (!Number.isFinite(date.getTime())) return false;
	const localMonth = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
	return localMonth === month;
}

export function splitBudgetAmount(
	parent: {
		amount: number;
		date: string;
		referenceDate?: string | null;
		spreadStart?: string | null;
		spreadEnd?: string | null;
	},
	parts: { budget: { id: number } | null; amount: number; referenceDate?: string | null }[],
	budgetId: number,
	asOf?: string,
): number {
	return parts
		.filter((part) => part.budget?.id === budgetId && (!asOf || partInMonth(part, parent, asOf)))
		.reduce((sum, part) => sum + Math.sign(parent.amount) * part.amount, 0);
}
