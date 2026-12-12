'use server';

import { revalidatePath } from 'next/cache';
import { fetchAPI } from '@/lib/shared/api.utils.actions';

export type ImportReference = { reference: string; currency: string };
export type ImportRow = {
	reference: string;
	date: string;
	valueDate: string | null;
	description: string;
	amount: number;
	sourceCurrency: string;
	originalAmount: number;
	kind: 'expense' | 'income';
	budgetId: number | null;
	statementOrder: number;
};
export type ImportBudget = {
	id: number;
	name: string;
	icon: string;
	startAt: string | null;
	endAt: string | null;
};
export type ImportHistory = { id: number; fileName: string; createdAt: string; count: number };

export async function checkStatement(
	account: string,
	references: ImportReference[],
): Promise<{ duplicates: string[] }> {
	return fetchAPI('statement-imports/check', {
		method: 'POST',
		body: JSON.stringify({ account, references }),
	});
}
export async function suggestStatementBudgets(
	names: string[],
): Promise<{ index: number; budgetId: number }[]> {
	return fetchAPI('statement-imports/suggestions', {
		method: 'POST',
		body: JSON.stringify({ names }),
	});
}
export async function getStatementBudgets(): Promise<ImportBudget[]> {
	return fetchAPI('statement-imports/budgets', { cache: 'no-store' });
}
export async function getStatementHistory(): Promise<ImportHistory[]> {
	return fetchAPI('statement-imports', { cache: 'no-store' });
}
export async function saveStatement(input: {
	account: string;
	fileName: string;
	accountId: number;
	rows: ImportRow[];
}): Promise<{ imported: number; skipped: number }> {
	const result = await fetchAPI('statement-imports', {
		method: 'POST',
		body: JSON.stringify(input),
	});
	revalidatePath('/');
	revalidatePath('/budgets');
	revalidatePath('/overview');
	return result;
}
export async function undoStatement(id: number): Promise<{ removed: number }> {
	const result = await fetchAPI(`statement-imports/${id}`, { method: 'DELETE' });
	revalidatePath('/');
	revalidatePath('/budgets');
	revalidatePath('/overview');
	return result;
}
