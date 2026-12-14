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
export type ForecastMovement = {
	date: string;
	time: string;
	// Real instants disambiguate repeated local times at the end of daylight saving.
	instant: number | null;
	amount: number;
	transaction: ForecastTransaction;
};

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

/** Three months of past context followed by the chosen forward-looking horizon. */
export function forecastWindow(asOf: string, months: number) {
	const historyStart = forecastHistoryStart(asOf);
	return {
		historyStart,
		openingDate: previousDate(historyStart),
		end: shiftMonths(asOf, months),
	};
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
	// Assemble ISO dates from parts: the textual order of an Intl locale can differ
	// between browsers and would break comparisons with YYYY-MM-DD ranges.
	const formatter = new Intl.DateTimeFormat('en-US', {
		timeZone: timezone,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
		hour: '2-digit',
		minute: '2-digit',
		second: '2-digit',
		hourCycle: 'h23',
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
		const instant = new Date(transaction.date);
		if (!Number.isFinite(instant.getTime())) continue;
		const parts = Object.fromEntries(
			formatter.formatToParts(instant).map(({ type, value }) => [type, value]),
		);
		const date = `${parts.year}-${parts.month}-${parts.day}`;
		const time = `${parts.hour}:${parts.minute}:${parts.second}.${String(instant.getUTCMilliseconds()).padStart(3, '0')}`;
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
					movements.push({
						date: occurrence,
						time,
						instant: occurrence === date ? instant.getTime() : null,
						amount,
						transaction,
					});
			}
		} else {
			if (date >= from && date <= through)
				movements.push({ date, time, instant: instant.getTime(), amount, transaction });
		}
	}
	return movements.sort(
		(a, b) =>
			a.date.localeCompare(b.date) ||
			a.time.localeCompare(b.time) ||
			Number(a.instant === null) - Number(b.instant === null) ||
			(a.instant ?? 0) - (b.instant ?? 0) ||
			a.transaction.id - b.transaction.id,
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
	const movementPoints = (items: ForecastMovement[], opening: number) => {
		let balance = opening;
		const points = items.map((event) => {
			const before = balance;
			balance += event.amount;
			return { date: event.date, time: event.time, before, after: balance };
		});
		return { points, balance };
	};
	const history = movementPoints(actual, startingBalance);
	const projected = movementPoints(future, currentBalance);
	return {
		history,
		projected,
		actual,
		future,
		end,
		incoming: future.reduce((sum, item) => sum + Math.max(0, item.amount), 0),
		outgoing: future.reduce((sum, item) => sum + Math.max(0, -item.amount), 0),
		lowest: projected.points.reduce(
			(lowest, point) => Math.min(lowest, point.after),
			currentBalance,
		),
		historyMatches: Math.abs(history.balance - currentBalance) < 0.005,
	};
}
