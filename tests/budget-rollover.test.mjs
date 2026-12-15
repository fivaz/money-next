import assert from 'node:assert/strict';
import { getTotalAccumulativeAmount } from '../src/lib/budget/budget.utils.ts';

assert.equal(
	getTotalAccumulativeAmount([
		{ isAccumulative: true, accumulativeAmount: 12000 },
		{ isAccumulative: false, accumulativeAmount: 5000 },
		{ isAccumulative: true, accumulativeAmount: -2000 },
		{ isAccumulative: true },
	]),
	10000,
);
console.log('PASS inactive budget rollover is excluded from the total');
