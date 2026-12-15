import test from 'node:test';
import assert from 'node:assert/strict';
import {
	validateSplit,
	splitEvenly,
	partInMonth,
	splitBudgetAmount,
} from '../src/lib/transaction/split.utils.ts';
import { summarizeMonths } from '../src/lib/overview/overview.ts';
import {
	getEmptyTransactionIn,
	getTransactionFromIn,
} from '../src/components/transaction/transaction-form/transaction-form.utils.ts';

const part = (id, amount) => ({ budget: id === null ? null : { id }, amount });
test('parts are positive and add up in whole rappen', () => {
	assert.equal(validateSplit(-12001, [part(1, 9000), part(2, 3001)]), null);
	assert.match(validateSplit(-12001, [part(1, 9000), part(2, 3000)]), /0.01 left/);
	assert.match(validateSplit(-12000, [part(1, 9000), part(2, 3001)]), /0.01 over/);
	assert.equal(validateSplit(-12000, [part(1, 9000), part(1, 3000)]), null);
	assert.equal(validateSplit(-12000, [part(1, 9000), part(null, 3000)]), null);
	assert.match(validateSplit(-12000, [part(1, 9000.5), part(2, 2999.5)]), /amount for each/);
	assert.match(validateSplit(-12000, [part(1, 12000), part(2, 0)]), /amount for each/);
});
test('even splits preserve every rappen', () => {
	assert.deepEqual(splitEvenly(-10001, 3), [3334, 3334, 3333]);
	assert.deepEqual(splitEvenly(0, 2), []);
});
test('overview counts the whole transaction once and budgets by reference month', () => {
	const tx = {
		amount: -12000,
		isPaid: true,
		date: '2026-02-10T12:00:00Z',
		referenceDate: '2026-03-15',
		spreadStart: null,
		spreadEnd: null,
		account: { id: 1 },
		destination: null,
		budget: null,
		allocations: [part(1, 9000), part(2, 3000)].map((p) => ({
			...p,
			budget: { ...p.budget, name: `Budget ${p.budget.id}` },
		})),
	};
	const periods = [
		{ month: '2026-02', cutoff: '2026-02-28', end: '2026-02-28' },
		{ month: '2026-03', cutoff: '2026-03-31', end: '2026-03-31' },
	];
	const result = summarizeMonths([tx], periods, 'Europe/Zurich', 1);
	assert.equal(result.months[0].expense, 12000);
	assert.equal(result.months[1].expense, 0);
	assert.deepEqual(result.budgetMonths[0].budgets, {});
	assert.deepEqual(result.budgetMonths[1].budgets, { 1: 9000, 2: 3000 });
});

test('overview uses the transaction amount for a single-budget transaction', () => {
	const tx = {
		amount: -12000,
		isPaid: true,
		date: '2026-02-10T12:00:00Z',
		referenceDate: '2026-03-15',
		spreadStart: null,
		spreadEnd: null,
		account: { id: 1 },
		destination: null,
		budget: { id: 1, name: 'Groceries' },
		allocations: [{ budget: { id: 1, name: 'Groceries' }, amount: 9000 }],
	};
	const periods = [{ month: '2026-03', cutoff: '2026-03-31', end: '2026-03-31' }];
	assert.deepEqual(summarizeMonths([tx], periods, 'Europe/Zurich', 1).budgetMonths[0].budgets, {
		1: 12000,
	});
	tx.allocations = [];
	assert.deepEqual(summarizeMonths([tx], periods, 'Europe/Zurich', 1).budgetMonths[0].budgets, {
		1: 12000,
	});
});

test('single-budget form submits only the budget reference, including after splitting', () => {
	const grocery = { id: 1, name: 'Groceries' },
		household = { id: 2, name: 'Household' };
	const tx = {
		id: 1,
		amount: -12000,
		budget: grocery,
		allocations: [{ budget: grocery, amount: 12000 }],
		account: { id: 1 },
	};
	const single = getEmptyTransactionIn(tx, [tx.account]);
	assert.equal(single.splitEnabled, false);
	assert.deepEqual(single.allocations, []);
	assert.equal(getTransactionFromIn(single).budget.id, 1);
	assert.deepEqual(getTransactionFromIn(single).allocations, []);
	const split = {
		...single,
		splitEnabled: true,
		allocations: [
			{ budget: grocery, amount: 9000 },
			{ budget: household, amount: 3000 },
		],
	};
	assert.equal(getTransactionFromIn(split).budget, null);
	assert.deepEqual(
		getTransactionFromIn(split).allocations.map((p) => p.amount),
		[9000, 3000],
	);
	assert.deepEqual(getTransactionFromIn({ ...split, splitEnabled: false }).allocations, []);
});

test('child dates select the right month, with a transaction-date fallback', () => {
	const parent = {
		date: '2026-02-10T12:00:00Z',
		referenceDate: '',
		spreadStart: '',
		spreadEnd: '',
	};
	assert.equal(partInMonth({ referenceDate: '2026-03-01' }, parent, '2026-03-30'), true);
	assert.equal(partInMonth({ referenceDate: '2026-03-01' }, parent, '2026-02-01'), false);
	assert.equal(partInMonth({ referenceDate: '' }, parent, '2026-02-01'), true);
	assert.equal(partInMonth({ referenceDate: '' }, parent, '2026-03-01'), false);
	assert.equal(partInMonth({}, { ...parent, referenceDate: '2026-04-01' }, '2026-04-01'), true);
});
test('overview distributes children by reference month and counts cash only once', () => {
	const tx = {
		amount: -12000,
		isPaid: true,
		date: '2026-02-10T12:00:00Z',
		referenceDate: '',
		spreadStart: '',
		spreadEnd: '',
		account: { id: 1 },
		destination: null,
		budget: null,
		allocations: [
			{ budget: { id: 1, name: 'Food' }, amount: 5000, referenceDate: '2026-01-20' },
			{ budget: { id: 1, name: 'Food' }, amount: 4000, referenceDate: '2026-03-15' },
			{ budget: null, amount: 3000, referenceDate: '2026-03-20' },
		],
	};
	const periods = ['01', '02', '03'].map((m) => ({
		month: `2026-${m}`,
		cutoff: `2026-${m}-28`,
		end: `2026-${m}-28`,
	}));
	const result = summarizeMonths([tx], periods, 'Europe/Zurich', 1);
	assert.deepEqual(
		result.budgetMonths.map((m) => m.budgets),
		[{ 1: 5000 }, {}, { 1: 4000, unbudgeted: 3000 }],
	);
	assert.deepEqual(
		result.months.map((m) => m.expense),
		[0, 12000, 0],
	);
});

test('budget totals sum only children in the selected month', () => {
	const tx = { amount: -12000, date: '2026-02-10T12:00:00Z', referenceDate: '' };
	const parts = [
		{ budget: { id: 1 }, amount: 5000, referenceDate: '2026-01-20' },
		{ budget: { id: 1 }, amount: 2500, referenceDate: '2026-03-15' },
		{ budget: { id: 1 }, amount: 1500, referenceDate: '2026-03-20' },
		{ budget: null, amount: 3000, referenceDate: '2026-03-20' },
	];
	assert.equal(splitBudgetAmount(tx, parts, 1, '2026-01-01'), -5000);
	assert.equal(splitBudgetAmount(tx, parts, 1, '2026-03-01'), -4000);
	assert.equal(splitBudgetAmount(tx, parts, 1, '2026-02-01'), 0);
	assert.equal(splitBudgetAmount({ ...tx, amount: 12000 }, parts, 1, '2026-03-01'), 4000);
});

test('transaction tags survive opening and submitting both single and split forms', () => {
	const transaction = {
		id: 4,
		amount: -3000,
		account: { id: 1 },
		budget: { id: 2 },
		tagIds: [7, 9],
	};
	const form = getEmptyTransactionIn(transaction, [transaction.account]);
	assert.deepEqual(form.tagIds, [7, 9]);
	assert.notEqual(form.tagIds, transaction.tagIds);
	assert.deepEqual(getTransactionFromIn(form).tagIds, [7, 9]);
	assert.deepEqual(
		getTransactionFromIn({
			...form,
			splitEnabled: true,
			allocations: [part(2, 2000), part(3, 1000)],
		}).tagIds,
		[7, 9],
	);
	assert.equal(
		getTransactionFromIn(getEmptyTransactionIn(undefined, [transaction.account])).tagIds,
		undefined,
	);
});
