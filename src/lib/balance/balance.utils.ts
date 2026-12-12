import useSWR, { mutate } from 'swr';
import { fetcher } from '@/lib/shared/api-client.utils';
import { dateParams } from '@/lib/const';

export const BALANCE_URL = `api/balance`;
export const UNPAID_BALANCE_URL = `${BALANCE_URL}/unpaid`;

export const getActualBalanceUrl = (asOf: string) => `${BALANCE_URL}?asOf=${asOf}`;

export const useActualBalance = (asOf: string) => {
	const { data } = useSWR<number>(getActualBalanceUrl(asOf), fetcher);
	return data;
};

export const useActualUnpaidBalance = () => {
	const { data } = useSWR<number>(UNPAID_BALANCE_URL, fetcher);
	return data || 0;
};

export const getBudgetedSpentUrl = (asOf: string) => `api/budgeted-spent?${dateParams(asOf)}`;

export const useBudgetedSpent = (asOf: string) => {
	const { data } = useSWR<number>(getBudgetedSpentUrl(asOf), fetcher);
	return data || 0;
};

export const getExpectedBalanceUrl = (asOf: string) =>
	`/api/sources/expected-balance?asOf=${encodeURIComponent(asOf)}`;
export const useExpectedBalance = (asOf: string) =>
	useSWR<number>(getExpectedBalanceUrl(asOf), fetcher);
export const mutateExpectedBalances = () =>
	mutate(
		(key) => typeof key === 'string' && key.startsWith('/api/sources/expected-balance?'),
		undefined,
		{ revalidate: true },
	);
