import assert from 'node:assert/strict';
import { overviewMonths, summarizeMonths } from '../src/lib/overview/overview.ts';

assert.deepEqual(overviewMonths('2024-03-08', 3), [
	{ month: '2024-01', cutoff: '2024-01-31' },
	{ month: '2024-02', cutoff: '2024-02-29' },
	{ month: '2024-03', cutoff: '2024-03-08' },
]);
assert.throws(() => overviewMonths('2024-02-30'));
const budget = { id: 12, name: 'Food' };
const summary = summarizeMonths([
	{ month: '2024-02', transactions: [
		{ amount: 10000, destination: null, budget: null },
		{ amount: -2501, destination: null, budget },
		{ amount: -499, destination: null, budget: null },
		{ amount: -8000, destination: { id: 1 }, budget: null },
	] },
	{ month: '2024-03', transactions: [ { amount: -1000, destination: null, budget } ] },
	{ month: '2024-04', transactions: [] },
]);
assert.deepEqual(summary.months, [
	{ month: '2024-02', income: 10000, expense: 3000, delta: 7000, budgets: { '12': 2501, unbudgeted: 499 } },
	{ month: '2024-03', income: 0, expense: 1000, delta: -1000, budgets: { '12': 1000 } },
	{ month: '2024-04', income: 0, expense: 0, delta: 0, budgets: {} },
]);
assert.deepEqual(summary.categories, [{ id: '12', name: 'Food' }, { id: 'unbudgeted', name: 'No budget' }]);
console.log('PASS overview periods, totals, categories and transfer exclusion');
