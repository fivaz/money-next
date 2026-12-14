import test from 'node:test';
import assert from 'node:assert/strict';
import { monthlyBudgetAmount } from '../src/lib/budget/monthly-budget.ts';

test('monthly changes carry forward without changing the baseline or future changes', () => {
 const entries = [
  { effectiveMonth: '2027-04-01', amount: 70000 },
  { effectiveMonth: '2027-01-01', amount: 65000 },
 ];
 assert.equal(monthlyBudgetAmount(50000, entries, '2026-12'), 50000);
 assert.equal(monthlyBudgetAmount(50000, entries, '2027-01'), 65000);
 assert.equal(monthlyBudgetAmount(50000, entries, '2027-03'), 65000);
 assert.equal(monthlyBudgetAmount(50000, entries, '2027-04'), 70000);
 assert.equal(monthlyBudgetAmount(50000, entries.slice(0, 1), '2027-02'), 50000);
});
