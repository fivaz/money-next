import assert from 'node:assert/strict';
import { spendingByTag, summarizeMonths } from '../src/lib/overview/overview.ts';

const tx = (extra) => ({
	date: '2026-01-15T12:00:00Z',
	isPaid: true,
	referenceDate: null,
	spreadStart: null,
	spreadEnd: null,
	account: { id: 1 },
	destination: null,
	...extra,
});
const periods = [
	{ month: '2026-01', cutoff: '2026-01-31', end: '2026-01-31' },
	{ month: '2026-02', cutoff: '2026-02-28', end: '2026-02-28' },
];
const data = [
	tx({ amount: -10000, budget: { id: 1, name: 'Food' }, referenceDate: '2026-02-01' }),
	tx({ amount: 2000, budget: { id: 1, name: 'Food' }, referenceDate: '2026-02-02' }),
	tx({
		amount: -5000,
		budget: null,
		allocations: [
			{ budget: { id: 1, name: 'Food' }, amount: 2000, referenceDate: '2026-02-03' },
			{ budget: { id: 2, name: 'Rent' }, amount: 3000, referenceDate: '2026-01-03' },
		],
	}),
	tx({ amount: -900, budget: null }),
	tx({ amount: -400, budget: { id: 3, name: 'Other' }, isPaid: false }),
];
const summary = summarizeMonths(data, periods, 'Europe/Zurich', 1);
const grouped = spendingByTag(summary.budgetMonths, [
	{ id: 11, name: 'Essential', color: '#112233', budgetIds: [1, 2] },
	{ id: 12, name: 'Variable', color: '#223344', budgetIds: [1] },
]);
assert.deepEqual(grouped.months[0].amounts, { 11: 3000, untagged: 900 });
assert.deepEqual(grouped.months[1].amounts, { 11: 10000, 12: 10000 });
assert.equal(grouped.groups.find((g) => g.id === 'untagged').color, '#000000');
assert.equal(summary.budgetMonths[1].expense, 10000, 'tag overlap must not change unique expenses');
assert.deepEqual(spendingByTag([], []).groups, []);
console.log('Budget tag grouping tests passed');
