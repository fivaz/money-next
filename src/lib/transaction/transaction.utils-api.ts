import { API, dateParams } from '@/lib/const';
import useSWR, { mutate } from 'swr';
import type { Transaction } from '@/lib/transaction/transaction.model';
import { fetcher } from '@/lib/shared/api-client.utils';

const getAccountTransactionsUrl = (accountId: number, asOf: string) =>
	`/api/${API.ACCOUNTS}/${accountId}/${API.TRANSACTIONS}?${dateParams(asOf)}`;

export const useAccountTransactions = (accountId: number, asOf: string) => {
	const url = getAccountTransactionsUrl(accountId, asOf);

	return useSWR<Transaction[]>(accountId > 0 ? url : null, fetcher);
};

const getAccountBalanceUrl = (accountId: number, asOf: string) =>
	`/api/${API.ACCOUNTS}/${accountId}/balance?${dateParams(asOf)}`;

export const useAccountBalance = (accountId: number, asOf: string) => {
	const url = getAccountBalanceUrl(accountId, asOf);

	const { data } = useSWR<number>(accountId > 0 ? url : null, fetcher);

	return data || 0;
};

type SourceType = 'account' | 'budget';

export const mutateTransactions = (
	_transaction: Omit<Transaction, 'id'>,
	_asOf: string,
	_source?: { type: SourceType; id: number },
) => {
	// A transaction can affect multiple budgets, accounts, and reference months.
	void mutate(
		(key) =>
			(Array.isArray(key) &&
				(key[0] === 'account-balance-history' ||
					key[0] === 'combined-balance-history' ||
					key[0] === 'overview-budget-history')) ||
			(typeof key === 'string' &&
				/^(\/?api\/)(budgets(?:\/|\?)|budgeted-spent(?:\?|$)|accounts\/|transactions\/overview(?:\?|$)|balance(?:\/|\?|$))/.test(
					key,
				)),
	);
};
