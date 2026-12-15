import assert from 'node:assert/strict';
import { fetchMonthlyBudgetPlans, visiblePlannedBudget } from '../src/lib/overview/budget-plans.ts';

const requests = [];
const monthly = {
	'2026-01': [
		{ id: 1, name: 'Food', amount: 50000, sortOrder: 0 },
		{ id: 2, name: 'Rent', amount: 100000, sortOrder: 1 },
	],
	'2026-02': [
		{ id: 1, name: 'Food', amount: 65000, sortOrder: 0 },
		{ id: 3, name: 'Travel', amount: 20000, sortOrder: 2 },
	],
	'2026-03': [],
};
const fetchMock = async (url) => {
	const date = new URL(url, 'http://localhost').searchParams.get('asOf');
	requests.push(date);
	return { ok: true, json: async () => monthly[date.slice(0, 7)] };
};
const plans = await fetchMonthlyBudgetPlans(['2026-01', '2026-02', '2026-03'], fetchMock);
assert.deepEqual(requests, ['2026-01-01', '2026-02-01', '2026-03-01']);
assert.deepEqual(
	plans.map(({ month }) => month),
	['2026-01', '2026-02', '2026-03'],
);
assert.deepEqual(visiblePlannedBudget(plans, [], 'budget', []), {
	amounts: [150000, 85000, 0],
	average: 235000 / 3,
});
assert.deepEqual(visiblePlannedBudget(plans, [], 'budget', ['1']), {
	amounts: [100000, 20000, 0],
	average: 40000,
});
const tags = [
	{ id: 10, budgetIds: [1, 2] },
	{ id: 11, budgetIds: [1] },
	{ id: 12, budgetIds: [] }, // A tag used only on transactions has no budget plan.
];
assert.deepEqual(visiblePlannedBudget(plans, tags, 'tag', []), {
	amounts: [150000, 85000, 0],
	average: 235000 / 3,
});
assert.deepEqual(visiblePlannedBudget(plans, tags, 'tag', ['tag:10']), {
	amounts: [50000, 85000, 0],
	average: 45000,
});
assert.deepEqual(visiblePlannedBudget(plans, tags, 'tag', ['tag:10', 'tag:11', 'budget:3']), {
	amounts: [0, 0, 0],
	average: 0,
});
assert.deepEqual(visiblePlannedBudget([], [], 'budget', []), { amounts: [], average: 0 });
await assert.rejects(fetchMonthlyBudgetPlans(['2026-01'], async () => ({ ok: false })));
await assert.rejects(
	fetchMonthlyBudgetPlans(['2026-01'], async () => ({
		ok: true,
		json: async () => [{ id: 1, name: 'Invalid', amount: null }],
	})),
);
await assert.rejects(
	fetchMonthlyBudgetPlans(['2026-01'], async () => ({
		ok: true,
		json: async () => [{ id: 1, name: 'Food', amount: -1 }],
	})),
);
await assert.rejects(
	fetchMonthlyBudgetPlans(['2026-01'], async () => ({
		ok: true,
		json: async () => [
			{ id: 1, name: 'Food', amount: 100 },
			{ id: 1, name: 'Food', amount: 100 },
		],
	})),
);
console.log('PASS monthly budget plans, filtering, multi-tag deduplication and fetch errors');
