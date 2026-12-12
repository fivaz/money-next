import assert from 'node:assert/strict';
import { overviewMonths, summarizeMonths, incomeBreakdown } from '../src/lib/overview/overview.ts';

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
assert.deepEqual(
	result.months.map(({ income, expense, delta }) => ({ income, expense, delta })),
	[
		{ income: 0, expense: 1000, delta: -1000 },
		{ income: 10000, expense: 1000, delta: 9000 },
		{ income: 0, expense: 1499, delta: -1499 },
	],
);
assert.deepEqual(
	result.budgetMonths.map((month) => month.budgets),
	[{}, { 12: 2000 }, { 12: 1000, unbudgeted: 499 }],
);
assert.deepEqual(result.categories, [
	{ id: '12', name: 'Food' },
	{ id: 'unbudgeted', name: 'No budget' },
]);
console.log(
	'PASS overview reference dates, recurrence, timezones, account filtering and transfer exclusion',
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
