import assert from 'node:assert/strict';
import {
	overviewMonths,
	summarizeMonths,
	incomeBreakdown,
	incomeBreakdownForMonth,
	paidBalanceMovementTotals,
} from '../src/lib/overview/overview.ts';
import {
	fetchAccountBalanceHistory,
	fetchCombinedBalanceHistory,
} from '../src/lib/overview/balance-history.ts';

const periods = overviewMonths('2024-03-08', 3);
assert.deepEqual(periods, [
	{ month: '2024-01', cutoff: '2024-01-31', end: '2024-01-31' },
	{ month: '2024-02', cutoff: '2024-02-29', end: '2024-02-29' },
	{ month: '2024-03', cutoff: '2024-03-08', end: '2024-03-31' },
]);
assert.throws(() => overviewMonths('2024-02-30'));
const budget = { id: 12, name: 'Food' };
const transaction = (values) => ({
	account: { id: 1 },
	isPaid: true,
	destination: null,
	budget: null,
	referenceDate: '',
	spreadStart: '',
	spreadEnd: '',
	...values,
});
const input = [
	transaction({ amount: 10000, date: '2024-02-02T12:00:00Z' }),
	transaction({ amount: -2501, date: '2024-03-10T12:00:00Z', budget, referenceDate: '2024-02-20' }),
	transaction({ amount: -499, date: '2024-02-29T23:30:00Z' }), // March in Zurich
	transaction({ amount: -8000, date: '2024-02-10T12:00:00Z', destination: { id: 2 } }),
	transaction({
		amount: -1000,
		date: '2024-01-01T12:00:00Z',
		budget,
		referenceDate: '2024-03-20',
		spreadStart: '2024-01-01',
		spreadEnd: '2024-03-31',
	}),
	transaction({ amount: -700, date: '2024-02-10T12:00:00Z', account: { id: 2 }, budget }),
	transaction({
		amount: -500,
		date: '2024-03-15T12:00:00Z',
		budget,
		referenceDate: '2024-02-15',
		isPaid: false,
	}),
	transaction({ amount: 501, date: '2024-03-15T12:00:00Z', budget, referenceDate: '2024-02-15' }),
];
const result = summarizeMonths(input, periods, 'Europe/Zurich', 1);
assert.deepEqual(result.activeMonths, ['2024-01', '2024-02', '2024-03']);

// Monthly figures show active months across the full year independently of the chart range.
// Net-zero activity still counts, while a different account and future transactions do not.
const yearPeriods = overviewMonths('2024-12-15');
const annualActivity = summarizeMonths([
	transaction({ amount: 100, date: '2024-01-10T12:00:00Z' }),
	transaction({ amount: -100, date: '2024-01-10T13:00:00Z' }),
	transaction({ amount: -50, date: '2024-06-05T12:00:00Z' }),
	transaction({ amount: -50, date: '2024-08-05T12:00:00Z', account: { id: 2 } }),
	transaction({ amount: -50, date: '2024-12-20T12:00:00Z' }),
], yearPeriods, 'UTC', 1);
assert.deepEqual(annualActivity.activeMonths, ['2024-01', '2024-06']);
assert.equal(annualActivity.months[0].delta, 0);
assert.deepEqual(summarizeMonths([], yearPeriods, 'UTC', 1).activeMonths, []);
assert.deepEqual(
	result.months.map(({ income, expense, delta }) => ({ income, expense, delta })),
	[
		{ income: 0, expense: 1000, delta: -1000 },
		{ income: 10000, expense: 9000, delta: 1000 },
		{ income: 0, expense: 1499, delta: -1499 },
	],
);
assert.deepEqual(
	result.budgetMonths.map((month) => month.budgets),
	[{}, { 12: 2000, unbudgeted: 8000 }, { 12: 1000, unbudgeted: 499 }],
);
assert.deepEqual(result.categories, [
	{ id: '12', name: 'Food' },
	{ id: 'unbudgeted', name: 'No budget' },
]);
console.log(
	'PASS overview reference dates, recurrence, timezones, account filtering and transfers',
);

const recipient = summarizeMonths(input, periods, 'Europe/Zurich', 2);
assert.deepEqual(recipient.months[1], {
	month: '2024-02',
	income: 8000,
	expense: 700,
	delta: 7300,
	budgets: {},
});
assert.equal(recipient.budgetMonths[1].income, 8000);
assert.deepEqual(recipient.budgetMonths[1].budgets, { 12: 700 });
const budgetedTransfer = transaction({
	amount: -5000,
	date: '2024-02-10T12:00:00Z',
	destination: { id: 2 },
	budget,
	referenceDate: '2024-03-01',
});
assert.deepEqual(
	summarizeMonths([budgetedTransfer], periods, 'Europe/Zurich', 1).budgetMonths[2].budgets,
	{ 12: 5000 },
);
assert.deepEqual(
	summarizeMonths([budgetedTransfer], periods, 'Europe/Zurich', 2).budgetMonths[2].budgets,
	{},
);
assert.equal(
	summarizeMonths([budgetedTransfer], periods, 'Europe/Zurich', 2).months[1].income,
	5000,
);

const splitTransfer = transaction({
	amount: -10000,
	date: '2024-02-10T12:00:00Z',
	destination: { id: 2 },
	allocations: [
		{ budget: { id: 12, name: 'Food' }, amount: 7000 },
		{ budget: { id: 13, name: 'Home' }, amount: 3000 },
	],
});
const sender = summarizeMonths([splitTransfer], periods, 'Europe/Zurich', 1);
assert.equal(sender.months[1].expense, 10000);
assert.deepEqual(sender.budgetMonths[1].budgets, { 12: 7000, 13: 3000 });
const receiver = summarizeMonths([splitTransfer], periods, 'Europe/Zurich', 2);
assert.equal(receiver.months[1].income, 10000);
assert.equal(receiver.budgetMonths[1].income, 10000);
assert.deepEqual(receiver.budgetMonths[1].budgets, {});
const selfTransfer = { ...splitTransfer, destination: { id: 1 } };
assert.equal(summarizeMonths([selfTransfer], periods, 'Europe/Zurich', 1).months[1].delta, 0);
assert.deepEqual(
	summarizeMonths([selfTransfer], periods, 'Europe/Zurich', 1).budgetMonths[1].budgets,
	{},
);

// Cash-flow charts can use reference dates without changing account balance movements.
const referencePeriods = overviewMonths('2024-03-15', 3);
const referenceTransactions = [
	transaction({ amount: 1000, date: '2024-01-20T12:00:00Z', referenceDate: '2024-02-10' }),
	transaction({ amount: -400, date: '2024-02-10T12:00:00Z', referenceDate: '2024-01-20', isPaid: false }),
	transaction({ amount: -100, date: '2024-02-29T23:30:00Z' }), // March in Zurich
	transaction({ amount: -300, date: '2024-01-01T12:00:00Z', referenceDate: '2024-02-10', spreadStart: '2024-01-01', spreadEnd: '2024-03-31' }),
	transaction({ amount: -200, date: '2024-01-01T12:00:00Z', spreadStart: '2024-01-01', spreadEnd: '2024-03-31' }),
	transaction({ amount: -999, date: '2024-01-01T12:00:00Z', referenceDate: '2024-03-20' }),
];
const referenced = summarizeMonths(referenceTransactions, referencePeriods, 'Europe/Zurich', 1, undefined, 'reference');
assert.deepEqual(referenced.months.map(({ income, expense }) => [income, expense]), [
	[0, 600], [1000, 500], [0, 300],
]);
assert.deepEqual(referenced.activeMonths, ['2024-01', '2024-02', '2024-03']);
assert.deepEqual(
	paidBalanceMovementTotals([referenceTransactions[0]], referencePeriods.slice(0, 1), 'UTC', 1),
	{ incoming: 1000, outgoing: 0 },
);

const datedSplitTransfer = {
	...splitTransfer,
	allocations: [
		{ budget, amount: 7000, referenceDate: '2024-01-20' },
		{ budget: null, amount: 3000, referenceDate: '2024-03-10' },
	],
};
const refSender = summarizeMonths([datedSplitTransfer], referencePeriods, 'UTC', 1, undefined, 'reference');
const refReceiver = summarizeMonths([datedSplitTransfer], referencePeriods, 'UTC', 2, undefined, 'reference');
assert.deepEqual(refSender.months.map((month) => month.expense), [7000, 0, 3000]);
assert.deepEqual(refReceiver.months.map((month) => month.income), [7000, 0, 3000]);
const partiallyDatedSplit = {
	...datedSplitTransfer,
	allocations: [datedSplitTransfer.allocations[0], { budget: null, amount: 3000 }],
};
assert.deepEqual(
	summarizeMonths([partiallyDatedSplit], referencePeriods, 'UTC', 1, undefined, 'reference')
		.months.map((month) => month.expense),
	[7000, 3000, 0],
);
assert.deepEqual(
	summarizeMonths([datedSplitTransfer], referencePeriods, 'UTC', undefined, [1, 2], 'reference')
		.months.map((month) => month.delta),
	[0, 0, 0],
);

const normal = incomeBreakdown(10000, [{ id: '12', name: 'Food', amount: 2500 }]);
assert.equal(normal.remaining, 7500);
assert.equal(normal.items[0].percentage, 25);
assert.equal(normal.overspent, 0);
const over = incomeBreakdown(10000, [{ id: '12', name: 'Food', amount: 12500 }]);
assert.equal(over.remaining, 0);
assert.equal(over.items[0].percentage, 125);
assert.equal(over.overspent, 2500);
assert.equal(incomeBreakdown(0, [{ id: '12', name: 'Food', amount: 1 }]).items[0].percentage, null);
console.log('PASS income breakdown for remaining, overspending and no income');

// The pie always uses only the selected reference month, even when a wider history is loaded.
const monthPie = incomeBreakdownForMonth(result, '2024-02');
assert.equal(monthPie.income, 10000);
assert.deepEqual(
	monthPie.items.map(({ id, amount }) => ({ id, amount })),
	[
		{ id: '12', amount: 2000 },
		{ id: 'unbudgeted', amount: 8000 },
	],
);
const febOnly = summarizeMonths(input, periods.slice(1, 2), 'Europe/Zurich', 1);
assert.deepEqual(incomeBreakdownForMonth(febOnly, '2024-02'), monthPie);
assert.equal(incomeBreakdownForMonth(result, '2024-01').income, 0);
assert.deepEqual(incomeBreakdownForMonth(result, '2030-01').items, []);

// Each account balance point comes from the existing dated balance API, including opening history.
const requests = [];
const values = { '2024-01-31': 125000, '2024-02-29': 130000, '2024-03-08': 127500 };
const mockFetch = async (url) => {
	requests.push(url);
	const date = new URL(url, 'http://localhost').searchParams.get('asOf');
	return { ok: true, json: async () => values[date] };
};
assert.deepEqual(
	await fetchAccountBalanceHistory(
		7,
		periods.map((p) => p.cutoff),
		mockFetch,
	),
	[125000, 130000, 127500],
);
assert.deepEqual(
	requests,
	periods.map((p) => `/api/accounts/7/balance?asOf=${p.cutoff}`),
);
await assert.rejects(fetchAccountBalanceHistory(7, ['2024-02-29'], async () => ({ ok: false })));
await assert.rejects(
	fetchAccountBalanceHistory(7, ['2024-02-29'], async () => ({ ok: true, json: async () => null })),
);
console.log('PASS single-month income breakdown and historical balance requests');

// All-account charts count external movements but ignore transfers between included accounts.
const allInput = [
	transaction({ amount: 10000, date: '2024-03-02T12:00:00Z' }),
	transaction({ amount: -3000, date: '2024-03-03T12:00:00Z', budget, referenceDate: '2024-03-03' }),
	transaction({ amount: -7000, date: '2024-03-04T12:00:00Z', destination: { id: 2 } }),
	transaction({
		amount: -2000,
		date: '2024-03-05T12:00:00Z',
		account: { id: 3 },
		destination: { id: 1 },
	}),
	transaction({
		amount: -1000,
		date: '2024-03-06T12:00:00Z',
		account: { id: 2 },
		destination: { id: 3 },
	}),
	transaction({ amount: -9000, date: '2024-03-06T12:00:00Z', account: { id: 3 } }),
];
const aggregate = summarizeMonths(
	allInput,
	overviewMonths('2024-03-31', 1),
	'UTC',
	undefined,
	[1, 2],
);
assert.deepEqual(
	{
		income: aggregate.months[0].income,
		expense: aggregate.months[0].expense,
		delta: aggregate.months[0].delta,
	},
	{ income: 12000, expense: 4000, delta: 8000 },
);
assert.deepEqual(aggregate.budgetMonths[0].budgets, { 12: 3000, unbudgeted: 1000 });
const aggregateFetch = async (url) => {
	const parsed = new URL(url, 'http://localhost');
	const id = Number(parsed.pathname.split('/')[3]);
	const day = parsed.searchParams.get('asOf') === '2024-01-31' ? 1 : 2;
	await Promise.resolve();
	return { ok: true, json: async () => id * 100 + day };
};
assert.deepEqual(
	await fetchCombinedBalanceHistory([1, 2, 3], ['2024-01-31', '2024-02-29'], aggregateFetch),
	[603, 606],
);
assert.deepEqual(await fetchCombinedBalanceHistory([], ['2024-01-31'], aggregateFetch), [0]);
await assert.rejects(
	fetchCombinedBalanceHistory([1, 2], ['2024-01-31'], async () => ({ ok: false })),
);
console.log('PASS combined accounts, internal transfers and summed balances');

// The account balance panel counts paid cash movements in the selected range, not budget reference dates.
const panelInput = [
	...input,
	transaction({ amount: -7000, date: '2024-03-05T12:00:00Z', isPaid: false }),
	transaction({ amount: 50000, date: '2024-03-09T12:00:00Z' }), // after the selected cutoff
];
assert.deepEqual(paidBalanceMovementTotals(panelInput, periods, 'Europe/Zurich', 1), {
	incoming: 10000,
	outgoing: 11499,
});
assert.deepEqual(paidBalanceMovementTotals(panelInput, periods.slice(-1), 'Europe/Zurich', 1), {
	incoming: 0,
	outgoing: 1499,
});
assert.deepEqual(paidBalanceMovementTotals(panelInput, periods, 'Europe/Zurich', 2), {
	incoming: 8000,
	outgoing: 700,
});
assert.deepEqual(
	paidBalanceMovementTotals(allInput, overviewMonths('2024-03-31', 1), 'UTC', undefined, [1, 2]),
	{
		incoming: 12000,
		outgoing: 4000,
	},
);
assert.deepEqual(paidBalanceMovementTotals([selfTransfer], periods, 'UTC', 1), {
	incoming: 0,
	outgoing: 0,
});
console.log('PASS paid incoming and outgoing totals for selected periods and accounts');
