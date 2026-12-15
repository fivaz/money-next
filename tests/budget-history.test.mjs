import assert from 'node:assert/strict';
import {
	cumulativeBudgetRemaining,
	fetchBudgetHistory,
} from '../src/lib/overview/budget-history.ts';

assert.deepEqual(
	cumulativeBudgetRemaining([
		{ remaining: 10000 },
		{ remaining: -5000 },
		{ remaining: -8000 },
		{ remaining: 0 },
	]),
	[10000, 5000, -3000, -3000],
);
assert.deepEqual(cumulativeBudgetRemaining([]), []);

const responses = {
	'2026-01-31': {
		budgets: [
			{ amount: 100000, isAccumulative: true, accumulativeAmount: 20000 },
			{ amount: 50000, isAccumulative: false, accumulativeAmount: 5000 },
		],
		spent: -40000,
	},
	'2026-02-15': {
		budgets: [{ amount: 120000, isAccumulative: true, accumulativeAmount: -25000 }],
		spent: -110000,
	},
	'2026-03-31': { budgets: [], spent: 1000 },
};
const requested = [];
const fetchMock = async (url) => {
	const parsed = new URL(url, 'http://localhost');
	const date = parsed.searchParams.get('asOf');
	requested.push([parsed.pathname, date]);
	return {
		ok: true,
		json: async () =>
			parsed.pathname === '/api/budgeted-spent' ? responses[date].spent : responses[date].budgets,
	};
};
assert.deepEqual(await fetchBudgetHistory(Object.keys(responses), fetchMock), [
	{ month: '2026-01', available: 170000, spent: 40000, remaining: 130000 },
	{ month: '2026-02', available: 95000, spent: 110000, remaining: -15000 },
	{ month: '2026-03', available: 0, spent: -1000, remaining: 1000 },
]);
assert.equal(requested.length, 6);
assert(
	requested.some(
		([path, date]) => path === '/api/budgets/with-carry-over' && date === '2026-02-15',
	),
);
assert.deepEqual(await fetchBudgetHistory([], fetchMock), []);
await assert.rejects(fetchBudgetHistory(['2026-01-01'], async () => ({ ok: false })));
await assert.rejects(
	fetchBudgetHistory(['2026-01-01'], async (url) => ({
		ok: true,
		json: async () =>
			url.includes('with-carry-over') ? [{ amount: 100, isAccumulative: true }] : 0,
	})),
);
await assert.rejects(
	fetchBudgetHistory(['2026-01-01'], async (url) => ({
		ok: true,
		json: async () => (url.includes('with-carry-over') ? [] : null),
	})),
);
console.log('PASS monthly budget history, rollover, negative balances and fetch errors');
