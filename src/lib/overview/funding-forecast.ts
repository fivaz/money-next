export type ForecastTransaction = {
	id: number;
	description: string;
	amount: number;
	date: string;
	isPaid: boolean;
	account: { id: number };
	destination: { id: number } | null;
	spreadStart: string | null;
	spreadEnd: string | null;
};
export type ForecastMovement = { date: string; amount: number; transaction: ForecastTransaction };

/** Add calendar months in UTC, clamping the day at month end. */
export function shiftMonths(date: string, months: number): string {
	const [year, month, day] = date.split('-').map(Number);
	const first = new Date(Date.UTC(year, month - 1 + months, 1));
	const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
	first.setUTCDate(Math.min(day, last));
	return first.toISOString().slice(0, 10);
}

export function forecastHistoryStart(asOf: string): string {
	return shiftMonths(`${asOf.slice(0, 7)}-01`, -3);
}
export function previousDate(date: string): string {
	const result = new Date(`${date}T00:00:00Z`);
	result.setUTCDate(result.getUTCDate() - 1);
	return result.toISOString().slice(0, 10);
}

/** Account cash flow uses the transaction date, never its budget reference date. */
export function forecastMovements(
	transactions: ForecastTransaction[],
	accountId: number | 'all',
	from: string,
	through: string,
	timezone: string,
	combinedAccountIds?: readonly number[],
): ForecastMovement[] {
	const formatter = new Intl.DateTimeFormat('en-CA', {
		timeZone: timezone,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
	});
	const movements: ForecastMovement[] = [];
	for (const transaction of transactions) {
		const inScope = (id: number) =>
			accountId === 'all' ? (combinedAccountIds?.includes(id) ?? true) : id === accountId;
		const incoming = transaction.destination ? inScope(transaction.destination.id) : false;
		const outgoing = inScope(transaction.account.id);
		if (!incoming && !outgoing) continue;
		// A same-account transfer has no net effect.
		const amount = transaction.destination
			? incoming && outgoing
				? 0
				: incoming
					? Math.abs(transaction.amount)
					: -Math.abs(transaction.amount)
			: transaction.amount;
		if (!amount) continue;
		if (transaction.spreadStart && transaction.spreadEnd) {
			// Matches AccountService: each spread transaction contributes once per calendar month.
			for (let month = `${from.slice(0, 7)}-01`; month <= through; month = shiftMonths(month, 1)) {
				if (
					month.slice(0, 7) < transaction.spreadStart.slice(0, 7) ||
					month.slice(0, 7) > transaction.spreadEnd.slice(0, 7)
				)
					continue;
				const occurrence =
					month.slice(0, 7) === transaction.spreadStart.slice(0, 7)
						? transaction.spreadStart
						: month;
				if (occurrence >= from && occurrence <= through)
					movements.push({ date: occurrence, amount, transaction });
			}
		} else {
			const date = formatter.format(new Date(transaction.date));
			if (date >= from && date <= through) movements.push({ date, amount, transaction });
		}
	}
	return movements.sort(
		(a, b) => a.date.localeCompare(b.date) || a.transaction.id - b.transaction.id,
	);
}

/** Past uses paid entries, while future uses all scheduled entries exactly once. */
export function fundingForecast(
	transactions: ForecastTransaction[],
	accountId: number | 'all',
	historyStart: string,
	asOf: string,
	end: string,
	startingBalance: number,
	currentBalance: number,
	timezone: string,
	combinedAccountIds?: readonly number[],
) {
	const events = forecastMovements(
		transactions,
		accountId,
		historyStart,
		end,
		timezone,
		combinedAccountIds,
	);
	const actual = events.filter((event) => event.date <= asOf && event.transaction.isPaid);
	const future = events.filter((event) => event.date > asOf);
	const dailyPoints = (items: ForecastMovement[], opening: number) => {
		let balance = opening;
		const points: { date: string; before: number; after: number }[] = [];
		for (const event of items) {
			const last = points[points.length - 1];
			if (last?.date === event.date) {
				balance += event.amount;
				last.after = balance;
			} else {
				const before = balance;
				balance += event.amount;
				points.push({ date: event.date, before, after: balance });
			}
		}
		return { points, balance };
	};
	const history = dailyPoints(actual, startingBalance);
	const projected = dailyPoints(future, currentBalance);
	return {
		history,
		projected,
		actual,
		future,
		end,
		incoming: future.reduce((sum, item) => sum + Math.max(0, item.amount), 0),
		outgoing: future.reduce((sum, item) => sum + Math.max(0, -item.amount), 0),
		lowest: Math.min(currentBalance, ...projected.points.map((point) => point.after)),
		historyMatches: Math.abs(history.balance - currentBalance) < 0.005,
	};
}
