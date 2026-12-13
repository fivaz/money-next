/** Use the same dated account-balance endpoint as the Accounts page for each chart point. */
export async function fetchAccountBalanceHistory(
	accountId: number,
	dates: readonly string[],
	fetchImpl: typeof fetch = fetch,
): Promise<number[]> {
	return Promise.all(
		dates.map(async (date) => {
			const response = await fetchImpl(
				`/api/accounts/${accountId}/balance?asOf=${encodeURIComponent(date)}`,
			);
			if (!response.ok) throw new Error('Could not load account balance history');
			const balance: unknown = await response.json();
			if (typeof balance !== 'number' || !Number.isFinite(balance)) {
				throw new Error('Invalid account balance');
			}
			return balance;
		}),
	);
}

export const accountBalanceHistoryKey = (accountId: number, dates: readonly string[]) =>
	['account-balance-history', accountId, dates] as const;
