import useSWR, { mutate } from 'swr';
import { Budget } from '@/lib/budget/budget.model';
import { API, dateParams } from '@/lib/const';
import { fetcher } from '@/lib/shared/api-client.utils';
import type { Transaction } from '@/lib/transaction/transaction.model';
import { useAsOf } from '@/lib/shared/date.utils.client';

const getBudgetUrl = (asOf: string) => `/api/${API.BUDGETS}?${dateParams(asOf)}`;

export const useBudgets = (date?: string) => {
	const currentDate = useAsOf();
	const asOf = date || currentDate;
	const { data: budgetsData, isLoading } = useSWR<Budget[]>(getBudgetUrl(asOf), fetcher);

	const budgets = budgetsData || [];

	return { budgets, isLoading };
};

export const getBudgetTransactionsUrl = (budgetId: number, asOf: string) =>
	`/api/${API.BUDGETS}/${budgetId}/${API.TRANSACTIONS}?${dateParams(asOf)}`;

export const useBudgetTransactions = (budgetId: number, asOf: string) => {
	const url = getBudgetTransactionsUrl(budgetId, asOf);

	return useSWR<Transaction[]>(budgetId > 0 ? url : null, fetcher);
};

export const mutateBudgets = (_asOf: string) => {
	// A dated amount can affect every later month, including cached budget selectors.
	void mutate(
		(key) =>
			(typeof key === 'string' && key.startsWith(`/api/${API.BUDGETS}?`)) ||
			(Array.isArray(key) &&
				(key[0] === 'overview-budget-plans' || key[0] === 'overview-budget-history')),
	);
};
