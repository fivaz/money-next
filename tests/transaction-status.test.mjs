import assert from 'node:assert/strict';
import {
	transactionIsScheduled,
	transactionLocalDate,
	transactionDisplayDate,
} from '../src/lib/transaction/transaction-status.ts';
const execution = '2026-12-14T23:30:00Z';
assert.equal(transactionLocalDate(execution, 'Europe/Zurich'), '2026-12-15');
assert.equal(transactionIsScheduled(execution, '2026-12-14', 'Europe/Zurich'), true);
assert.equal(transactionIsScheduled(execution, '2026-12-15', 'Europe/Zurich'), false);
assert.equal(transactionIsScheduled(execution, '', 'UTC'), false);
assert.equal(transactionDisplayDate('2026-12-14T08:30:00Z', 'UTC'), '14 Dec - 08:30');
assert.equal(transactionDisplayDate(execution, 'Europe/Zurich'), '15 Dec - 00:30');
console.log('Transaction status respects local calendar dates and hydration.');
