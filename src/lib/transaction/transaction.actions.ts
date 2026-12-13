'use server';

import {
	PaginatedTransactions,
	type Transaction,
	validatePaginatedTransactions,
} from '@/lib/transaction/transaction.model';
import { fetchAPI } from '@/lib/shared/api.utils.actions';
import { API } from '@/lib/const';
import { revalidatePath } from 'next/cache';

export async function searchTransactions(
	query: string,
	page: number,
): Promise<PaginatedTransactions> {
	//spring data's pagination is zero-based
	const springDataPage = page - 1;
	const data = await fetchAPI(`${API.TRANSACTIONS}/search?query=${query}&page=${springDataPage}`);

	return validatePaginatedTransactions(data);
}

export async function createTransactionAction(transaction: Omit<Transaction, 'id'>) {
	const saved = await fetchAPI(API.TRANSACTIONS, {
		method: 'POST',
		body: JSON.stringify(transaction),
	});
	revalidatePath('/budgets');
	revalidatePath('/overview');
	return saved;
}

export async function updateTransactionAction(transaction: Transaction) {
	const saved = await fetchAPI(`${API.TRANSACTIONS}/${transaction.id}`, {
		method: 'PUT',
		body: JSON.stringify(transaction),
	});
	revalidatePath('/budgets');
	revalidatePath('/overview');
	return saved;
}

export async function deleteTransactionAction(id: number): Promise<void> {
	await fetchAPI(`${API.TRANSACTIONS}/${id}`, {
		method: 'DELETE',
	});
	revalidatePath('/budgets');
	revalidatePath('/overview');
}

export async function getTransactionsByDateDataset() {
	return fetchAPI(`${API.TRANSACTIONS}/monthly-summary`);
}
