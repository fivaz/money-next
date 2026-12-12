import assert from 'node:assert/strict';
import { statementPositions } from '../src/lib/statement-import/statement-order.ts';

const rows = [
	{ date: '2026-07-02', isExchange: false, selected: true },
	{ date: '2026-07-03', isExchange: false, selected: true },
	{ date: '2026-07-02', isExchange: false, selected: false },
	{ date: '2026-07-02', isExchange: true, selected: false },
	{ date: '2026-07-02', isExchange: false, selected: true },
];
assert.deepEqual(statementPositions(rows), [0, 0, 1, null, 2]);
assert.deepEqual(statementPositions(rows.map((row) => ({ ...row, selected: !row.selected }))), [0, 0, 1, null, 2]);
assert.deepEqual(statementPositions([]), []);
console.log('PASS statement positions preserve per-date order across skipped rows and partial selections');
