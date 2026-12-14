async function fetchBalance(
	accountId: number,
	date: string,
	fetchImpl: typeof fetch,
): Promise<number> {
	const response = await fetchImpl(
		`/api/accounts/${accountId}/balance?asOf=${encodeURIComponent(date)}`,
	);
	if (!response.ok) throw new Error('Could not load account balance history');
	const balance: unknown = await response.json();
	if (typeof balance !== 'number' || !Number.isFinite(balance))
		throw new Error('Invalid account balance');
	return balance;
}
/** Use the same dated account-balance endpoint as the Accounts page for each chart point. */
export async function fetchAccountBalanceHistory(
	accountId: number,
	dates: readonly string[],
	fetchImpl: typeof fetch = fetch,
): Promise<number[]> {
	return Promise.all(dates.map((date) => fetchBalance(accountId, date, fetchImpl)));
}
/** Sum the balances for the listed accounts; limit simultaneous requests for larger account lists. */
export async function fetchCombinedBalanceHistory(
	accountIds: readonly number[],
	dates: readonly string[],
	fetchImpl: typeof fetch = fetch,
): Promise<number[]> {
	const result = dates.map(() => 0);
	const jobs = accountIds.flatMap((id) => dates.map((date, index) => ({ id, date, index })));
	let next = 0;
	async function worker() {
		while (next < jobs.length) {
			const job = jobs[next++];
			const value = await fetchBalance(job.id, job.date, fetchImpl);
			result[job.index] += value;
		}
	}
	await Promise.all(Array.from({ length: Math.min(8, jobs.length) }, () => worker()));
	return result;
}
export const accountBalanceHistoryKey = (accountId: number, dates: readonly string[]) =>
	['account-balance-history', accountId, dates] as const;
export const combinedBalanceHistoryKey = (
	accountIds: readonly number[],
	dates: readonly string[],
) => ['combined-balance-history', accountIds, dates] as const;
