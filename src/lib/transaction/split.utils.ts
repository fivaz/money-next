export type SplitPart = { budget: { id: number } | null; amount: number };

export function validateSplit(amount: number, parts: SplitPart[]): string | null {
	if (!Number.isSafeInteger(amount) || amount === 0) return 'Enter a valid transaction amount.';
	if (parts.length < 2) return 'Choose at least two budgets.';
	if (parts.some((part) => !part.budget)) return 'Choose a budget for each line.';
	if (new Set(parts.map((part) => part.budget!.id)).size !== parts.length)
		return 'Choose a different budget for each line.';
	if (parts.some((part) => !Number.isSafeInteger(part.amount) || part.amount <= 0))
		return 'Enter an amount for each budget.';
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
