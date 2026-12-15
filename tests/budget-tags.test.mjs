import assert from 'node:assert/strict';
import {
	distinctSpendingColors,
	spendingByTag,
	summarizeMonths,
} from '../src/lib/overview/overview.ts';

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
	tx({ amount: -700, budget: { id: 3, name: 'Other' } }),
	tx({ amount: -600, budget: { id: 4, name: 'Leisure' } }),
	tx({ amount: -400, budget: { id: 3, name: 'Other' }, isPaid: false }),
];
const summary = summarizeMonths(data, periods, 'Europe/Zurich', 1);
const grouped = spendingByTag(summary.budgetContributions, [
	{ id: 11, name: 'Essential', color: '#112233', budgetIds: [1, 2] },
	{ id: 12, name: 'Variable', color: '#223344', budgetIds: [1] },
]);
assert.deepEqual(grouped.months[0].amounts, {
	'tag:11': 3000,
	'budget:unbudgeted': 900,
	'budget:3': 700,
	'budget:4': 600,
});
assert.deepEqual(grouped.months[1].amounts, { 'tag:11': 10000, 'tag:12': 10000 });
assert.equal(grouped.groups.find((g) => g.id === 'budget:3').name, 'Other');
assert.equal(grouped.groups.find((g) => g.id === 'budget:4').name, 'Leisure');
assert.equal(grouped.groups.find((g) => g.id === 'budget:unbudgeted').name, 'No budget');
assert.equal(summary.budgetMonths[1].expense, 10000, 'tag overlap must not change unique expenses');

const tagged = summarizeMonths(
	[
		tx({ amount: -10000, budget: { id: 1, name: 'Food' }, tagIds: [11, 12] }),
		tx({ amount: 2000, budget: { id: 1, name: 'Food' }, tagIds: [11, 12] }),
		tx({ amount: -4000, budget: null, tagIds: [12] }),
		tx({
			amount: -3000,
			budget: null,
			tagIds: [11],
			allocations: [
				{ budget: { id: 1, name: 'Food' }, amount: 1000, referenceDate: '2026-02-01' },
				{ budget: { id: 2, name: 'Rent' }, amount: 2000, referenceDate: '2026-01-01' },
			],
		}),
	],
	periods,
	'Europe/Zurich',
	1,
);
const taggedGroups = spendingByTag(tagged.budgetContributions, [
	{ id: 11, name: 'Essential', color: '#112233', budgetIds: [1, 2] },
	{ id: 12, name: 'Variable', color: '#223344', budgetIds: [] },
]);
assert.deepEqual(taggedGroups.months[0].amounts, { 'tag:11': 10000, 'tag:12': 12000 });
assert.deepEqual(taggedGroups.months[1].amounts, { 'tag:11': 1000 });
assert.equal(
	tagged.budgetMonths[0].expense,
	14000,
	'transaction tags do not change the unique expense',
);

assert.deepEqual(spendingByTag([], []).groups, []);
const manyGroups = [
	{ id: 'unbudgeted' },
	...Array.from({ length: 150 }, (_, i) => ({ id: `budget:${i}` })),
];
const uniqueColors = distinctSpendingColors(manyGroups);
assert.equal(uniqueColors[0], '#000000');
assert.equal(new Set(uniqueColors).size, manyGroups.length);
const repeatedPreferred = distinctSpendingColors([
	{ id: 'tag:1', color: '#123456' },
	{ id: 'tag:2', color: '#123456' },
	{ id: 'budget:unbudgeted', color: '#123456' },
]);
assert.equal(repeatedPreferred[0], '#123456');
assert.equal(repeatedPreferred[2], '#000000');
assert.equal(new Set(repeatedPreferred).size, 3);
console.log('Budget tag grouping tests passed');
