import test from 'node:test';
import assert from 'node:assert/strict';
import { validateSplit, splitEvenly } from '../src/lib/transaction/split.utils.ts';
import { summarizeMonths } from '../src/lib/overview/overview.ts';
import { getEmptyTransactionIn, getTransactionFromIn } from '../src/components/transaction/transaction-form/transaction-form.utils.ts';

const part = (id, amount) => ({ budget: id === null ? null : { id }, amount });
test('allocations are positive, distinct and add up in whole rappen', () => {
  assert.equal(validateSplit(-12001, [part(1, 9000), part(2, 3001)]), null);
  assert.match(validateSplit(-12001, [part(1, 9000), part(2, 3000)]), /0.01 left/);
  assert.match(validateSplit(-12000, [part(1, 9000), part(2, 3001)]), /0.01 over/);
  assert.match(validateSplit(-12000, [part(1, 9000), part(1, 3000)]), /different budget/);
  assert.match(validateSplit(-12000, [part(1, 9000), part(null, 3000)]), /Choose a budget/);
  assert.match(validateSplit(-12000, [part(1, 9000.5), part(2, 2999.5)]), /amount for each/);
  assert.match(validateSplit(-12000, [part(1, 12000), part(2, 0)]), /amount for each/);
});
test('even splits preserve every rappen', () => {
  assert.deepEqual(splitEvenly(-10001, 3), [3334, 3334, 3333]);
  assert.deepEqual(splitEvenly(0, 2), []);
});
test('overview counts the whole transaction once and budgets by reference month', () => {
  const tx = { amount: -12000, isPaid: true, date: '2026-02-10T12:00:00Z', referenceDate: '2026-03-15', spreadStart: null, spreadEnd: null, account: { id: 1 }, destination: null, budget: null, allocations: [part(1,9000), part(2,3000)].map(p => ({ ...p, budget: {...p.budget, name: `Budget ${p.budget.id}`} })) };
  const periods = [{month:'2026-02', cutoff:'2026-02-28', end:'2026-02-28'}, {month:'2026-03', cutoff:'2026-03-31', end:'2026-03-31'}];
  const result = summarizeMonths([tx], periods, 'Europe/Zurich', 1);
  assert.equal(result.months[0].expense, 12000);
  assert.equal(result.months[1].expense, 0);
  assert.deepEqual(result.budgetMonths[0].budgets, {});
  assert.deepEqual(result.budgetMonths[1].budgets, {'1':9000,'2':3000});
});

test('overview uses the transaction amount for a single-budget transaction', () => {
  const tx = { amount: -12000, isPaid: true, date: '2026-02-10T12:00:00Z', referenceDate: '2026-03-15', spreadStart: null, spreadEnd: null, account: { id: 1 }, destination: null, budget: { id: 1, name: 'Groceries' }, allocations: [{ budget: { id: 1, name: 'Groceries' }, amount: 9000 }] };
  const periods = [{month:'2026-03', cutoff:'2026-03-31', end:'2026-03-31'}];
  assert.deepEqual(summarizeMonths([tx], periods, 'Europe/Zurich', 1).budgetMonths[0].budgets, {'1':12000});
  tx.allocations = [];
  assert.deepEqual(summarizeMonths([tx], periods, 'Europe/Zurich', 1).budgetMonths[0].budgets, {'1':12000});
});

test('single-budget form submits only the budget reference, including after splitting', () => {
  const grocery = {id:1, name:'Groceries'}, household = {id:2, name:'Household'};
  const tx = {id:1, amount:-12000, budget:grocery, allocations:[{budget:grocery,amount:12000}], account:{id:1}};
  const single = getEmptyTransactionIn(tx, [tx.account]);
  assert.equal(single.splitEnabled, false);
  assert.deepEqual(single.allocations, []);
  assert.equal(getTransactionFromIn(single).budget.id, 1);
  assert.deepEqual(getTransactionFromIn(single).allocations, []);
  const split = {...single, splitEnabled:true, allocations:[{budget:grocery,amount:9000},{budget:household,amount:3000}]};
  assert.equal(getTransactionFromIn(split).budget, null);
  assert.deepEqual(getTransactionFromIn(split).allocations.map(p=>p.amount), [9000, 3000]);
  assert.deepEqual(getTransactionFromIn({...split, splitEnabled:false}).allocations, []);
});
