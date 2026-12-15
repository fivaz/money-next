'use client';

import { ChartPlaceholder } from '@/components/overview/OverviewSkeleton';

import { formatChf } from '@/lib/shared/utils';

import { useMemo, useState } from 'react';
import useSWR from 'swr';
import {
	accountBalanceHistoryKey,
	combinedBalanceHistoryKey,
	fetchAccountBalanceHistory,
	fetchCombinedBalanceHistory,
} from '@/lib/overview/balance-history';
import { Bar, Chart, Doughnut, Line } from 'react-chartjs-2';
import {
	ArcElement,
	BarElement,
	CategoryScale,
	Chart as ChartJS,
	Legend,
	LineElement,
	LinearScale,
	PointElement,
	Tooltip,
	type ChartOptions,
	type Plugin,
} from 'chart.js';
import clsx from 'clsx';
import { PlusIcon, XIcon } from 'lucide-react';
import {
	incomeBreakdownForMonth,
	paidBalanceMovementTotals,
	distinctSpendingColors,
	spendingByTag,
	summarizeMonths,
	type OverviewPeriod,
	type OverviewTransaction,
} from '@/lib/overview/overview';
import type { Account } from '@/lib/account/account.model';
import type { BudgetTag } from '@/lib/budget-tags/budget-tags.model';
import { fetchMonthlyBudgetPlans, visiblePlannedBudget } from '@/lib/overview/budget-plans';
import { cumulativeBudgetRemaining, fetchBudgetHistory } from '@/lib/overview/budget-history';
import { Listbox, ListboxOption } from '@/components/base/listbox';
import IconView from '@/components/icon-picker/IconView';
import { useActualBalance } from '@/lib/balance/balance.utils';
import { useAsOf } from '@/lib/shared/date.utils.client';

ChartJS.register(
	ArcElement,
	BarElement,
	CategoryScale,
	Legend,
	LineElement,
	LinearScale,
	PointElement,
	Tooltip,
);

// Draw across the whole plot even when the selected range has only one month.
const zeroBalanceLine: Plugin<'line'> = {
	id: 'zeroBalanceLine',
	beforeDatasetsDraw(chart) {
		const { ctx, chartArea, scales } = chart;
		if (!chartArea || !scales.y) return;
		const y = scales.y.getPixelForValue(0);
		if (y < chartArea.top || y > chartArea.bottom) return;
		ctx.save();
		ctx.strokeStyle = '#d6a338';
		ctx.lineWidth = 1.5;
		ctx.setLineDash([3, 4]);
		ctx.beginPath();
		ctx.moveTo(chartArea.left, y);
		ctx.lineTo(chartArea.right, y);
		ctx.stroke();
		ctx.restore();
	},
};

const plannedSeriesId = '__planned_budget__';

// The average is dotted; each month's plan is a solid cap linked to its bar.
const plannedBudgetMarkers: Plugin<'bar'> = {
	id: 'plannedBudgetMarkers',
	afterDatasetsDraw(chart) {
		const { ctx, chartArea, scales } = chart;
		const dataset = chart.data.datasets.find(
			(item) => (item as typeof item & { seriesId?: string }).seriesId === plannedSeriesId,
		);
		if (!dataset || !chartArea || !scales.x || !scales.y || !dataset.data.length) return;
		const amounts = dataset.data as number[];
		const average = amounts.reduce((sum, amount) => sum + amount, 0) / amounts.length;
		const averageY = scales.y.getPixelForValue(average);
		ctx.save();
		ctx.strokeStyle = '#b7791f';
		ctx.lineWidth = 2;
		ctx.setLineDash([3, 5]);
		ctx.beginPath();
		ctx.moveTo(chartArea.left, averageY);
		ctx.lineTo(chartArea.right, averageY);
		ctx.stroke();
		ctx.setLineDash([]);
		amounts.forEach((amount, index) => {
			const x = scales.x.getPixelForValue(index);
			const y = scales.y.getPixelForValue(amount);
			const spent = chart.data.datasets.reduce((total, item, datasetIndex) => {
				if (!chart.isDatasetVisible(datasetIndex)) return total;
				const value = item.data[index];
				return total + (typeof value === 'number' ? value : 0);
			}, 0);
			const top = scales.y.getPixelForValue(spent);
			if (y < top - 3) {
				ctx.strokeStyle = '#475569';
				ctx.lineWidth = 1;
				ctx.beginPath();
				ctx.moveTo(x, top);
				ctx.lineTo(x, y);
				ctx.stroke();
			}
			// White outline keeps the cap legible on both colored bars and the background.
			ctx.lineCap = 'round';
			ctx.strokeStyle = '#ffffff';
			ctx.lineWidth = 6;
			ctx.beginPath();
			ctx.moveTo(x - 11, y);
			ctx.lineTo(x + 11, y);
			ctx.stroke();
			ctx.strokeStyle = '#334155';
			ctx.lineWidth = 3;
			ctx.stroke();
		});
		ctx.restore();
	},
};

const ranges = [1, 3, 6, 12] as const;
const palette = [
	'#d97706',
	'#0d9488',
	'#8b5cf6',
	'#f43f5e',
	'#0284c7',
	'#65a30d',
	'#c026d3',
	'#ea580c',
	'#4f46e5',
	'#0f766e',
];
type AccountSelection = number | 'all' | null;
type ChartRange = (typeof ranges)[number];
const currency = formatChf;
const monthLabel = (month: string) =>
	new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(
		new Date(`${month}-01T00:00:00Z`),
	);
const dateLabel = (date: string) =>
	new Intl.DateTimeFormat('en', {
		day: 'numeric',
		month: 'short',
		year: 'numeric',
		timeZone: 'UTC',
	}).format(new Date(`${date}T00:00:00Z`));
const card =
	'rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_4px_16px_#1f293708] dark:border-slate-700 dark:bg-[#1e2a38]';

export default function OverviewCharts({
	accounts,
	tags,
	transactions,
	periods,
	timezone,
}: {
	accounts: Account[];
	tags: BudgetTag[];
	transactions: OverviewTransaction[];
	periods: OverviewPeriod[];
	timezone: string;
}) {
	const asOf = useAsOf();
	const totalBalance = useActualBalance(asOf);
	const [trendRange, setTrendRange] = useState<ChartRange>(6);
	const [balanceRange, setBalanceRange] = useState<ChartRange>(6);
	const [budgetRange, setBudgetRange] = useState<ChartRange>(6);
	const [budgetHistoryRange, setBudgetHistoryRange] = useState<ChartRange>(6);
	const [budgetGrouping, setBudgetGrouping] = useState<'budget' | 'tag'>('budget');
	const [hiddenSpendingSeries, setHiddenSpendingSeries] = useState<string[]>([]);
	const [trendAccount, setTrendAccount] = useState<AccountSelection>(accounts[0]?.id ?? null);
	const [balanceAccount, setBalanceAccount] = useState<AccountSelection>(accounts[0]?.id ?? null);
	const [budgetAccount, setBudgetAccount] = useState<AccountSelection>(accounts[0]?.id ?? null);
	const [pieAccount, setPieAccount] = useState<AccountSelection>(accounts[0]?.id ?? null);
	const accountIds = useMemo(() => accounts.map((account) => account.id), [accounts]);
	const resolveAccount = (selected: AccountSelection): AccountSelection =>
		selected === 'all' && accounts.length
			? 'all'
			: accounts.some((account) => account.id === selected)
				? selected
				: (accounts[0]?.id ?? null);
	const selectedTrend = resolveAccount(trendAccount);
	const selectedBalance = resolveAccount(balanceAccount);
	const selectedBudget = resolveAccount(budgetAccount);
	const selectedPie = resolveAccount(pieAccount);
	const trend = useMemo(
		() =>
			summarizeMonths(
				selectedTrend === null ? [] : transactions,
				periods,
				timezone,
				typeof selectedTrend === 'number' ? selectedTrend : undefined,
				selectedTrend === 'all' ? accountIds : undefined,
				'reference',
			),
		[transactions, periods, timezone, selectedTrend, accountIds],
	);
	const budget = useMemo(
		() =>
			summarizeMonths(
				selectedBudget === null ? [] : transactions,
				periods,
				timezone,
				typeof selectedBudget === 'number' ? selectedBudget : undefined,
				selectedBudget === 'all' ? accountIds : undefined,
			),
		[transactions, periods, timezone, selectedBudget, accountIds],
	);
	const pie = useMemo(
		() =>
			summarizeMonths(
				selectedPie === null ? [] : transactions,
				periods,
				timezone,
				typeof selectedPie === 'number' ? selectedPie : undefined,
				selectedPie === 'all' ? accountIds : undefined,
			),
		[transactions, periods, timezone, selectedPie, accountIds],
	);
	const visible = trend.months.slice(-trendRange);
	const monthlyFigures = trend.months.filter((month) => trend.activeMonths.includes(month.month));
	const budgetHistoryDates = useMemo(
		() => periods.slice(-budgetHistoryRange).map((period) => period.cutoff),
		[periods, budgetHistoryRange],
	);
	const {
		data: budgetHistory,
		error: budgetHistoryError,
		isLoading: budgetHistoryLoading,
		mutate: retryBudgetHistory,
	} = useSWR(['overview-budget-history', budgetHistoryDates] as const, ([, dates]) =>
		fetchBudgetHistory(dates),
	);
	const cumulativeRemaining = cumulativeBudgetRemaining(budgetHistory ?? []);
	const visiblePeriods = useMemo(() => periods.slice(-balanceRange), [periods, balanceRange]);
	const balanceMovements = useMemo(
		() =>
			paidBalanceMovementTotals(
				selectedBalance === null ? [] : transactions,
				visiblePeriods,
				timezone,
				typeof selectedBalance === 'number' ? selectedBalance : undefined,
				selectedBalance === 'all' ? accountIds : undefined,
			),
		[transactions, visiblePeriods, timezone, selectedBalance, accountIds],
	);
	const {
		data: balances,
		error: balanceError,
		isLoading: balanceLoading,
		mutate: retryBalances,
	} = useSWR(
		selectedBalance === null
			? null
			: selectedBalance === 'all'
				? combinedBalanceHistoryKey(
						accountIds,
						visiblePeriods.map((period) => period.cutoff),
					)
				: accountBalanceHistoryKey(
						selectedBalance,
						visiblePeriods.map((period) => period.cutoff),
					),
		([, scope, dates]: readonly [string, number | readonly number[], readonly string[]]) =>
			typeof scope === 'number'
				? fetchAccountBalanceHistory(scope, dates)
				: fetchCombinedBalanceHistory(scope, dates),
	);
	const planMonths = useMemo(
		() => periods.slice(-budgetRange).map((period) => period.month),
		[periods, budgetRange],
	);
	const {
		data: monthlyPlans,
		error: planError,
		isLoading: planLoading,
		mutate: retryPlans,
	} = useSWR(['overview-budget-plans', planMonths] as const, ([, months]) =>
		fetchMonthlyBudgetPlans(months),
	);
	const visibleBudgets = budget.budgetMonths.slice(-budgetRange);
	const trendLabels = visible.map((item) => monthLabel(item.month));
	const balanceLabels = visiblePeriods.map((period) => monthLabel(period.month));
	const budgetLabels = visibleBudgets.map((month) => monthLabel(month.month));
	const totals = visible.reduce(
		(acc, month) => ({
			income: acc.income + month.income,
			expense: acc.expense + month.expense,
			delta: acc.delta + month.delta,
		}),
		{ income: 0, expense: 0, delta: 0 },
	);
	const usedCategories = budget.categories.filter((category) =>
		visibleBudgets.some((month) => (month.budgets[category.id] || 0) > 0),
	);

	const commonOptions: ChartOptions<'line'> = {
		responsive: true,
		maintainAspectRatio: false,
		interaction: { mode: 'index', intersect: false },
		plugins: {
			legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8, padding: 18 } },
			tooltip: {
				callbacks: { label: (ctx) => `${ctx.dataset.label}: ${currency(ctx.parsed.y ?? 0)}` },
			},
		},
		scales: {
			x: { grid: { display: false } },
			y: {
				ticks: { callback: (value) => currency(Number(value)) },
				grid: { color: 'rgba(148,163,184,0.14)' },
			},
		},
	};
	const balanceOptions: ChartOptions<'line'> = {
		...commonOptions,
		scales: {
			...commonOptions.scales,
			y: {
				...commonOptions.scales?.y,
				beginAtZero: true,
			},
		},
	};
	const spendingOptions: ChartOptions<'bar'> = {
		responsive: true,
		maintainAspectRatio: false,
		interaction: { mode: 'index', intersect: false },
		plugins: {
			legend: { display: false },
			tooltip: {
				callbacks: { label: (ctx) => `${ctx.dataset.label}: ${currency(ctx.parsed.y ?? 0)}` },
			},
		},
		scales: {
			x: { stacked: true, grid: { display: false } },
			y: {
				stacked: true,
				beginAtZero: true,
				ticks: { callback: (value) => currency(Number(value)) },
				grid: { color: 'rgba(148,163,184,0.14)' },
			},
		},
	};
	const trendData = {
		labels: trendLabels,
		datasets: [
			{
				label: 'Income',
				data: visible.map((month) => month.income),
				borderColor: '#059669',
				backgroundColor: '#059669',
				tension: 0.25,
				pointRadius: 4,
			},
			{
				label: 'Expenses',
				data: visible.map((month) => month.expense),
				borderColor: '#f43f5e',
				backgroundColor: '#f43f5e',
				tension: 0.25,
				pointRadius: 4,
			},
			{
				label: 'Delta',
				data: visible.map((month) => month.delta),
				borderColor: '#d97706',
				backgroundColor: '#d97706',
				tension: 0.25,
				pointRadius: 4,
			},
		],
	};
	const balanceData = {
		labels: balanceLabels,
		datasets: [
			{
				label: 'Account balance',
				data: balances ?? visiblePeriods.map(() => null),
				borderColor: '#6366f1',
				backgroundColor: '#6366f1',
				tension: 0,
				pointRadius: 4,
			},
		],
	};
	const tagSpending = spendingByTag(budget.budgetContributions.slice(-budgetRange), tags);
	const availablePlans = planError ? undefined : monthlyPlans;
	const allPlannedBudgets = new Map<number, { id: number; name: string }>();
	for (const month of availablePlans ?? [])
		for (const item of month.budgets) allPlannedBudgets.set(item.id, item);
	const groupMap = new Map<
		string,
		{ id: string; name: string; color: string; kind: 'tag' | 'budget' }
	>();
	if (budgetGrouping === 'budget') {
		for (const category of usedCategories)
			groupMap.set(category.id, { ...category, color: '', kind: 'budget' });
		for (const item of allPlannedBudgets.values()) {
			const id = String(item.id);
			if (!groupMap.has(id)) groupMap.set(id, { id, name: item.name, color: '', kind: 'budget' });
		}
	} else {
		for (const group of tagSpending.groups) groupMap.set(group.id, group);
		for (const tag of tags) {
			const id = `tag:${tag.id}`;
			if (!groupMap.has(id) && tag.budgetIds.some((budgetId) => allPlannedBudgets.has(budgetId)))
				groupMap.set(id, { id, name: tag.name, color: tag.color, kind: 'tag' });
		}
		for (const item of allPlannedBudgets.values()) {
			const id = `budget:${item.id}`;
			if (!groupMap.has(id) && !tags.some((tag) => tag.budgetIds.includes(item.id)))
				groupMap.set(id, { id, name: item.name, color: '', kind: 'budget' });
		}
	}
	const spendingGroups = [...groupMap.values()];
	const spendingMonths =
		budgetGrouping === 'budget'
			? visibleBudgets.map((month) => ({ month: month.month, amounts: month.budgets }))
			: tagSpending.months;
	const planned = availablePlans
		? visiblePlannedBudget(availablePlans, tags, budgetGrouping, hiddenSpendingSeries)
		: null;
	const seriesColors = distinctSpendingColors(spendingGroups);
	const budgetData = {
		labels: budgetLabels,
		datasets: [
			...spendingGroups.map((group, index) => ({
				seriesId: group.id,
				label:
					budgetGrouping === 'tag' && group.kind === 'budget' && group.id !== 'budget:unbudgeted'
						? `${group.name} (budget)`
						: group.name,
				data: spendingMonths.map((month) => month.amounts[group.id] || 0),
				backgroundColor: seriesColors[index],
				hidden: hiddenSpendingSeries.includes(group.id),
				borderColor:
					group.id === 'unbudgeted' || group.id === 'budget:unbudgeted' ? '#94a3b8' : 'transparent',
				borderWidth: group.id === 'unbudgeted' || group.id === 'budget:unbudgeted' ? 1 : 0,
				borderRadius: 3,
			})),
			...(planned
				? [
						{
							seriesId: plannedSeriesId,
							label: 'Monthly planned budget',
							data: planned.amounts,
							backgroundColor: 'transparent',
							hidden: true,
							borderColor: 'transparent',
							borderWidth: 0,
							borderRadius: 0,
						},
					]
				: []),
		],
	};
	const plannedSpendingOptions: ChartOptions<'bar'> = {
		...spendingOptions,
		plugins: {
			...spendingOptions.plugins,
			tooltip: {
				callbacks: {
					label: (ctx) => `${ctx.dataset.label}: ${currency(ctx.parsed.y ?? 0)}`,
					footer: (items) => {
						const index = items[0]?.dataIndex;
						return planned && index !== undefined
							? `Planned budget: ${currency(planned.amounts[index])}`
							: '';
					},
				},
			},
		},
		scales: {
			...spendingOptions.scales,
			y: {
				...spendingOptions.scales?.y,
				suggestedMax: planned ? Math.max(0, ...planned.amounts) : undefined,
			},
		},
	};
	const pieMonth = periods[periods.length - 1].month;
	const breakdown = incomeBreakdownForMonth(pie, pieMonth);
	const slices = [
		...breakdown.items.map((item, index) => ({
			...item,
			color:
				item.id === 'unbudgeted'
					? '#000000'
					: palette[
							pie.categories.findIndex((category) => category.id === item.id) % palette.length
						] || palette[index % palette.length],
		})),
		...(breakdown.remaining > 0
			? [
					{
						id: 'remaining',
						name: 'Remaining income',
						amount: breakdown.remaining,
						percentage:
							breakdown.income > 0 ? (breakdown.remaining / breakdown.income) * 100 : null,
						color: '#cbd5e1',
					},
				]
			: []),
	];
	const allocationData = {
		labels: slices.map((item) => item.name),
		datasets: [
			{
				data: slices.map((item) => item.amount),
				backgroundColor: slices.map((item) => item.color),
				borderWidth: 0,
			},
		],
	};
	const allocationOptions: ChartOptions<'doughnut'> = {
		responsive: true,
		maintainAspectRatio: false,
		plugins: {
			legend: { display: false },
			tooltip: {
				callbacks: {
					label: (ctx) => {
						const item = slices[ctx.dataIndex];
						return `${item.name}: ${currency(item.amount)} (${item.percentage?.toFixed(1)}% of income)`;
					},
				},
			},
		},
	};

	return (
		<div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
			<p className="order-0 text-sm text-gray-500 lg:col-span-5 dark:text-gray-400">
				Total balance covers all accounts. Income, expenses and delta follow the account and time
				range selected in the cash-flow chart.
			</p>
			<div className="order-0 grid gap-3 sm:grid-cols-2 lg:col-span-5 xl:grid-cols-4">
				{[
					{ label: 'Total balance', value: totalBalance, color: 'text-slate-800 dark:text-white' },
					{
						label: 'Income',
						value: totals.income,
						color: 'text-emerald-600 dark:text-emerald-400',
					},
					{ label: 'Expenses', value: totals.expense, color: 'text-rose-600 dark:text-rose-400' },
					{
						label: 'Delta',
						value: totals.delta,
						color:
							totals.delta < 0
								? 'text-rose-600 dark:text-rose-400'
								: 'text-amber-600 dark:text-amber-400',
					},
				].map((item) => (
					<div key={item.label} className={card}>
						<p className="text-sm text-gray-500 dark:text-gray-400">{item.label}</p>
						<p className={clsx('mt-2 text-xl font-semibold tabular-nums', item.color)}>
							{item.value === undefined ? '—' : currency(item.value)}
						</p>
					</div>
				))}
			</div>
			<section
				className={clsx(card, 'order-1 lg:col-span-3')}
				aria-labelledby="overview-trend-title"
			>
				<AccountSelector
					label="Account for income, expenses and delta"
					accounts={accounts}
					value={selectedTrend}
					onChange={setTrendAccount}
				/>
				<h2
					id="overview-trend-title"
					className="text-lg font-semibold text-gray-900 dark:text-white"
				>
					Income, expenses and delta
				</h2>
				<p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
					Delta is income minus expenses. Reference dates are used when available.
				</p>
				<ChartRangeControl
					label="Income, expenses and delta time range"
					value={trendRange}
					onChange={setTrendRange}
				/>
				{selectedTrend !== null ? (
					<div className="mt-4 h-72 sm:h-80">
						<Line
							key={trendRange}
							data={trendData}
							options={commonOptions}
							aria-label="Income, expenses and delta by month"
							role="img"
						/>
					</div>
				) : (
					<p className="py-16 text-center text-sm text-gray-500">
						Add an account to view the chart.
					</p>
				)}
			</section>
			<section
				className={clsx(card, 'order-3 lg:col-span-5')}
				aria-labelledby="overview-balance-title"
			>
				<AccountSelector
					label="Account for balance history"
					accounts={accounts}
					value={selectedBalance}
					onChange={setBalanceAccount}
				/>
				<h2
					id="overview-balance-title"
					className="text-lg font-semibold text-gray-900 dark:text-white"
				>
					Account balance over time
				</h2>
				<p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
					Paid balance at the end of each month, and on the selected date for the latest month.
				</p>
				<ChartRangeControl
					label="Account balance time range"
					value={balanceRange}
					onChange={setBalanceRange}
				/>
				{selectedBalance !== null && (
					<div className="mt-5">
						<p className="mb-2 text-xs text-slate-500 dark:text-slate-400">
							Paid movements · {dateLabel(`${visiblePeriods[0].month}-01`)} –{' '}
							{dateLabel(visiblePeriods[visiblePeriods.length - 1].cutoff)}
						</p>
						<div className="grid grid-cols-2 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/40">
							{[
								['Incoming', balanceMovements.incoming],
								['Outgoing', balanceMovements.outgoing],
							].map(([label, value]) => (
								<div
									key={label}
									className="border-slate-200 p-3 not-last:border-r dark:border-slate-700"
								>
									<p className="text-xs font-medium text-slate-500">{label}</p>
									<p className="mt-1 font-semibold text-slate-900 tabular-nums dark:text-white">
										{currency(Number(value))}
									</p>
								</div>
							))}
						</div>
					</div>
				)}
				{selectedBalance !== null && balanceLoading ? (
					<div role="status" aria-label="Loading account balance history">
						<ChartPlaceholder className="h-72 sm:h-80" />
					</div>
				) : selectedBalance !== null ? (
					<div className="mt-4 h-72 sm:h-80">
						<Line
							key={balanceRange}
							data={balanceData}
							options={balanceOptions}
							plugins={[zeroBalanceLine]}
							aria-label="Account balance by month"
							role="img"
						/>
					</div>
				) : (
					<p className="py-16 text-center text-sm text-gray-500">
						Add an account to view the chart.
					</p>
				)}

				{balanceLoading && (
					<p className="mt-2 text-xs text-gray-500" role="status">
						Loading account balance history…
					</p>
				)}
				{balanceError && (
					<p className="mt-2 text-sm text-red-600" role="alert">
						Could not load account balance history.{' '}
						<button
							type="button"
							className="font-semibold underline"
							onClick={() => void retryBalances()}
						>
							Retry
						</button>
					</p>
				)}
				{balances && (
					<details className="mt-4">
						<summary className="cursor-pointer text-sm font-semibold">Balance figures</summary>
						<table className="mt-2 w-full text-left text-sm">
							<caption className="sr-only">Account balance by month</caption>
							<thead>
								<tr>
									<th className="py-2">Month</th>
									<th className="py-2">Balance</th>
								</tr>
							</thead>
							<tbody>
								{visiblePeriods.map((month, index) => (
									<tr key={month.month} className="border-t border-gray-100 dark:border-gray-700">
										<th scope="row" className="py-2 font-medium">
											{monthLabel(month.month)}
										</th>
										<td className="py-2">{currency(balances[index])}</td>
									</tr>
								))}
							</tbody>
						</table>
					</details>
				)}
			</section>

			<section
				className={clsx(card, 'order-4 lg:col-span-5')}
				aria-labelledby="overview-budget-title"
			>
				<AccountSelector
					label="Account for spending by budget or tag"
					accounts={accounts}
					value={selectedBudget}
					onChange={setBudgetAccount}
				/>
				<h2
					id="overview-budget-title"
					className="text-lg font-semibold text-gray-900 dark:text-white"
				>
					Spending by {budgetGrouping === 'budget' ? 'budget' : 'tag'}
				</h2>
				<p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
					Paid expenses net of refunds, using reference dates when available.{' '}
					{budgetGrouping === 'tag'
						? 'Untagged budgets remain separate. A transaction appears once per matching tag, so different tag totals may overlap. Current tags apply to all shown months.'
						: 'Includes transactions without a budget.'}
				</p>
				<div
					role="group"
					aria-label="Group spending by"
					className="clear-both mt-4 inline-flex rounded-lg bg-gray-100 p-1 dark:bg-gray-800"
				>
					{(['budget', 'tag'] as const).map((grouping) => (
						<button
							key={grouping}
							type="button"
							aria-pressed={budgetGrouping === grouping}
							onClick={() => setBudgetGrouping(grouping)}
							className={clsx(
								'rounded-md px-3 py-1.5 text-sm font-semibold transition',
								budgetGrouping === grouping
									? 'bg-white text-gray-900 shadow-sm dark:bg-gray-600 dark:text-white'
									: 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white',
							)}
						>
							{grouping === 'budget' ? 'Budgets' : 'Tags'}
						</button>
					))}
				</div>
				<ChartRangeControl
					label="Spending time range"
					value={budgetRange}
					onChange={setBudgetRange}
				/>
				{planLoading && (
					<p role="status" className="mt-3 text-sm text-slate-500">
						Loading planned budgets…
					</p>
				)}
				{planError && (
					<p role="alert" className="mt-3 text-sm text-red-600">
						Could not load planned budgets.{' '}
						<button
							type="button"
							className="font-semibold underline"
							onClick={() => void retryPlans()}
						>
							Retry
						</button>
					</p>
				)}
				{spendingGroups.length ? (
					<>
						<div className="mt-4 overflow-x-auto">
							<div
								className="h-[32rem] sm:h-[40rem]"
								style={{ minWidth: Math.max(700, budgetRange * 100) }}
							>
								<Bar
									key={`${budgetRange}-${budgetGrouping}`}
									data={budgetData}
									datasetIdKey="seriesId"
									options={plannedSpendingOptions}
									plugins={[plannedBudgetMarkers]}
									aria-label={`Monthly expenses and planned budget by ${budgetGrouping}`}
									role="img"
								/>
							</div>
						</div>
						<div
							className="mt-4 flex flex-wrap items-center gap-2"
							role="group"
							aria-label="Spending chart legend"
						>
							{spendingGroups.map((group, index) => {
								const visible = !hiddenSpendingSeries.includes(group.id);
								const label = budgetData.datasets[index].label;
								return (
									<button
										key={group.id}
										type="button"
										aria-label={`${visible ? 'Hide' : 'Show'} ${label} ${visible ? 'from' : 'in'} the chart`}
										title={`${visible ? 'Hide' : 'Show'} ${label}`}
										onClick={() =>
											setHiddenSpendingSeries((current) =>
												current.includes(group.id)
													? current.filter((id) => id !== group.id)
													: [...current, group.id],
											)
										}
										className={clsx(
											'inline-flex min-h-9 items-center gap-2 rounded-lg border px-2.5 py-1.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500',
											visible
												? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
												: 'border-dashed border-slate-300 text-slate-500 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-400 dark:hover:bg-slate-800',
										)}
									>
										<span
											className={clsx('size-3 shrink-0 rounded-full', !visible && 'opacity-40')}
											style={{ backgroundColor: seriesColors[index] }}
										/>
										<span className={clsx(!visible && 'line-through')}>{label}</span>
										{visible ? (
											<XIcon className="size-3.5 shrink-0" aria-hidden="true" />
										) : (
											<PlusIcon className="size-3.5 shrink-0" aria-hidden="true" />
										)}
									</button>
								);
							})}
							<button
								type="button"
								onClick={() => setHiddenSpendingSeries([])}
								disabled={!spendingGroups.some((group) => hiddenSpendingSeries.includes(group.id))}
								className="min-h-9 rounded-lg px-2 text-sm font-semibold text-amber-700 underline hover:text-amber-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 disabled:opacity-40 dark:text-amber-400"
							>
								Show all
							</button>
							<button
								type="button"
								onClick={() =>
									setHiddenSpendingSeries((current) => [
										...new Set([...current, ...spendingGroups.map((group) => group.id)]),
									])
								}
								disabled={spendingGroups.every((group) => hiddenSpendingSeries.includes(group.id))}
								className="min-h-9 rounded-lg px-2 text-sm font-semibold text-amber-700 underline hover:text-amber-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 disabled:opacity-40 dark:text-amber-400"
							>
								Hide all
							</button>
						</div>
						<p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
							Select × to hide a series. Select + to restore it.
						</p>
						{planned && (
							<div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-600 dark:text-slate-300">
								<span className="inline-flex items-center gap-2">
									<span
										className="w-7 border-t-2 border-dotted border-amber-700"
										aria-hidden="true"
									/>
									Average planned: <strong>{currency(planned.average)}</strong>
								</span>
								<span className="inline-flex items-center gap-2">
									<span
										className="w-5 rounded border-t-[3px] border-slate-700 dark:border-slate-200"
										aria-hidden="true"
									/>
									Monthly planned budget
								</span>
							</div>
						)}
						{planned && (
							<p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
								Plans include visible budgets once, before rollover. Budgets are shared across
								accounts; transaction-only tags have no separate plan.
							</p>
						)}
						<details className="mt-4">
							<summary className="cursor-pointer text-sm font-semibold">Spending figures</summary>
							<div className="mt-2 overflow-x-auto">
								<table className="w-full text-left text-sm">
									<caption className="sr-only">Monthly spending by {budgetGrouping}</caption>
									<thead>
										<tr>
											<th scope="col" className="py-2 pr-4">
												{budgetGrouping === 'budget' ? 'Budget' : 'Tag or budget'}
											</th>
											{spendingMonths.map((month) => (
												<th
													key={month.month}
													scope="col"
													className="px-3 py-2 text-right whitespace-nowrap"
												>
													{monthLabel(month.month)}
												</th>
											))}
										</tr>
									</thead>
									<tbody>
										{planned && (
											<tr className="border-t border-gray-100 dark:border-gray-700">
												<th scope="row" className="py-2 pr-4 text-left font-semibold">
													Planned budget
												</th>
												{spendingMonths.map((month, index) => (
													<td
														key={month.month}
														className="px-3 py-2 text-right whitespace-nowrap tabular-nums"
													>
														{currency(planned.amounts[index])}
													</td>
												))}
											</tr>
										)}
										{spendingGroups.map(
											(group, index) =>
												!hiddenSpendingSeries.includes(group.id) && (
													<tr
														key={group.id}
														className="border-t border-gray-100 dark:border-gray-700"
													>
														<th scope="row" className="py-2 pr-4 text-left font-medium">
															<span
																className="mr-2 inline-block size-3 rounded-full"
																style={{ backgroundColor: seriesColors[index] }}
															/>
															{budgetData.datasets[index].label}
														</th>
														{spendingMonths.map((month) => (
															<td
																key={month.month}
																className="px-3 py-2 text-right whitespace-nowrap tabular-nums"
															>
																{currency(month.amounts[group.id] || 0)}
															</td>
														))}
													</tr>
												),
										)}
									</tbody>
								</table>
							</div>
						</details>
					</>
				) : (
					<p className="py-16 text-center text-sm text-gray-500">No expenses in this period.</p>
				)}
			</section>
			<section
				className={clsx(card, 'order-2 lg:col-span-2')}
				aria-labelledby="overview-allocation-title"
			>
				<AccountSelector
					label="Account for income by budget spending"
					accounts={accounts}
					value={selectedPie}
					onChange={setPieAccount}
				/>
				<h2
					id="overview-allocation-title"
					className="text-lg font-semibold text-gray-900 dark:text-white"
				>
					Income by budget spending
				</h2>
				<p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
					Paid income in {monthLabel(pieMonth)}: <strong>{currency(breakdown.income)}</strong>.
					Percentages show each expense as a share of income.
				</p>
				{breakdown.overspent > 0 && breakdown.income > 0 && (
					<p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800 dark:bg-red-950/40 dark:text-red-200">
						Expenses exceed income by {currency(breakdown.overspent)}. The chart shows each budget’s
						share of spending; the percentages below are shares of income.
					</p>
				)}
				{breakdown.income > 0 ? (
					<div className="mt-4 h-64 sm:h-72">
						<Doughnut
							data={allocationData}
							options={allocationOptions}
							aria-label="Income allocated to budget spending"
							role="img"
						/>
					</div>
				) : (
					<p className="py-8 text-center text-sm text-gray-500">
						No income in this period; percentages of income are unavailable.
					</p>
				)}
				<ul className="mt-4 grid gap-2 sm:grid-cols-2" aria-label="Budget shares of income">
					{slices.map((item) => (
						<li
							key={item.id}
							className="flex items-center justify-between gap-3 rounded-lg bg-gray-50 px-3 py-2 text-sm dark:bg-gray-900/50"
						>
							<span className="flex min-w-0 items-center gap-2">
								<span
									className="size-3 shrink-0 rounded-full"
									style={{ backgroundColor: item.color }}
								/>
								<span className="truncate">{item.name}</span>
							</span>
							<span className="shrink-0 font-semibold tabular-nums">
								{item.percentage === null ? '—' : `${item.percentage.toFixed(1)}%`}{' '}
								<span className="font-normal text-gray-500 dark:text-gray-400">
									· {currency(item.amount)}
								</span>
							</span>
						</li>
					))}
				</ul>
			</section>

			<section
				className={clsx(card, 'order-5 lg:col-span-5')}
				aria-labelledby="budget-history-title"
			>
				<h2
					id="budget-history-title"
					className="text-lg font-semibold text-gray-900 dark:text-white"
				>
					Budget remaining over time
				</h2>
				<p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
					Available budget including rollover, minus paid budgeted spending across all accounts.
					Each point covers the whole month, as on the Budgets page. The dotted line adds the monthly
					remaining amounts across the selected range, including any rollover already present in those
					amounts.
				</p>
				<ChartRangeControl
					label="Budget remaining time range"
					value={budgetHistoryRange}
					onChange={setBudgetHistoryRange}
				/>
				{budgetHistoryLoading ? (
					<div role="status" aria-label="Loading budget history">
						<ChartPlaceholder className="h-72 sm:h-80" />
					</div>
				) : budgetHistoryError ? (
					<p className="mt-4 text-sm text-red-600" role="alert">
						Could not load budget history.{' '}
						<button
							type="button"
							className="font-semibold underline"
							onClick={() => void retryBudgetHistory()}
						>
							Retry
						</button>
					</p>
				) : (
					budgetHistory && (
						<>
							<div className="mt-4 overflow-x-auto">
								<div
									className="h-72 sm:h-80"
									style={{ minWidth: Math.max(500, budgetHistoryRange * 65) }}
								>
									<Chart
										type="bar"
										data={{
											labels: budgetHistory.map((item) => monthLabel(item.month)),
											datasets: [
												{
													label: 'Available budget',
													type: 'bar',
													order: 1,
													data: budgetHistory.map((item) => item.available),
													backgroundColor: '#d97706',
													borderRadius: 3,
												},
												{
													label: 'Budgeted spending',
													type: 'bar',
													order: 1,
													data: budgetHistory.map((item) => item.spent),
													backgroundColor: '#94a3b8',
													borderRadius: 3,
												},
												{
													label: 'Remaining',
													type: 'bar',
													order: 1,
													data: budgetHistory.map((item) => item.remaining),
													backgroundColor: budgetHistory.map((item) =>
														item.remaining < 0 ? '#e11d48' : '#0d9488',
													),
													borderRadius: 3,
												},
												{
													type: 'line',
													label: 'Cumulative remaining',
													data: cumulativeRemaining,
													borderColor: '#0f766e',
													backgroundColor: '#0f766e',
													borderDash: [3, 5],
													borderWidth: 2,
													pointRadius: 3,
													pointBackgroundColor: '#0f766e',
													tension: 0,
													order: 0,
												},
											],
										}}
										options={{
											responsive: true,
											maintainAspectRatio: false,
											interaction: { mode: 'index', intersect: false },
											plugins: {
												legend: {
													position: 'bottom',
													labels: { usePointStyle: true, boxWidth: 8, padding: 18 },
												},
												tooltip: {
													callbacks: {
														label: (ctx) => `${ctx.dataset.label}: ${currency(ctx.parsed.y ?? 0)}`,
													},
												},
											},
											scales: {
												x: { grid: { display: false } },
												y: {
													beginAtZero: true,
													ticks: { callback: (value) => currency(Number(value)) },
													grid: { color: 'rgba(148,163,184,0.14)' },
												},
											},
										}}
										aria-label="Available budget, spending and remaining by month"
										role="img"
									/>
								</div>
							</div>
							<details className="mt-4">
								<summary className="cursor-pointer text-sm font-semibold">Budget figures</summary>
								<div className="mt-2 overflow-x-auto">
									<table className="w-full text-left text-sm">
										<caption className="sr-only">
											Monthly budget figures across all accounts
										</caption>
										<thead>
											<tr>
												<th>Month</th>
												<th>Available</th>
												<th>Spent</th>
												<th>Remaining</th>
												<th>Cumulative remaining</th>
											</tr>
										</thead>
										<tbody>
											{budgetHistory.map((item, index) => (
												<tr
													key={item.month}
													className="border-t border-gray-100 dark:border-gray-700"
												>
													<th scope="row" className="py-2 pr-4 font-medium">
														{monthLabel(item.month)}
													</th>
													<td className="py-2 pr-4">{currency(item.available)}</td>
													<td className="py-2 pr-4">{currency(item.spent)}</td>
													<td className="py-2">{currency(item.remaining)}</td>
													<td className="py-2 pl-4">{currency(cumulativeRemaining[index])}</td>
												</tr>
											))}
										</tbody>
									</table>
								</div>
							</details>
						</>
					)
				)}
			</section>

			<details className={clsx(card, 'order-5 lg:col-span-5')}>
				<summary className="cursor-pointer font-semibold text-gray-900 dark:text-white">
					Monthly figures
				</summary>
				<p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
					Months with activity in the last 12 months, for the account selected in the cash-flow
					chart.
				</p>
				{monthlyFigures.length === 0 && (
					<p className="mt-4 text-sm text-gray-500 dark:text-gray-400">
						No transactions in this period.
					</p>
				)}
				<div className="mt-4 overflow-x-auto">
					<table className="w-full text-left text-sm">
						<caption className="sr-only">Income, expenses and delta per month</caption>
						<thead className="text-gray-500">
							<tr>
								<th className="py-2 pr-4">Month</th>
								<th className="py-2 pr-4">Income</th>
								<th className="py-2 pr-4">Expenses</th>
								<th className="py-2">Delta</th>
							</tr>
						</thead>
						<tbody>
							{monthlyFigures.map((month) => (
								<tr key={month.month} className="border-t border-gray-100 dark:border-gray-700">
									<th scope="row" className="py-2 pr-4 font-medium">
										{monthLabel(month.month)}
									</th>
									<td className="py-2 pr-4">{currency(month.income)}</td>
									<td className="py-2 pr-4">{currency(month.expense)}</td>
									<td className="py-2">{currency(month.delta)}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			</details>
			<p className="order-6 text-xs leading-relaxed text-gray-500 lg:col-span-5 dark:text-gray-400">
				The cash-flow chart includes paid and unpaid transactions through the selected date. Account
				balances use paid transactions through each date. Budget charts use paid transactions and
				cover complete months, as on the Budgets page. Transfers count as income or expenses for a
				single selected account; transfers between included accounts are excluded when viewing all
				accounts. Recurring transactions are counted in each applicable month.
			</p>
		</div>
	);
}

function ChartRangeControl({
	label,
	value,
	onChange,
}: {
	label: string;
	value: ChartRange;
	onChange: (range: ChartRange) => void;
}) {
	return (
		<div className="clear-both mt-4 flex items-center gap-3">
			<span className="text-xs font-medium text-gray-500 dark:text-gray-400">Time range</span>
			<div
				role="group"
				aria-label={label}
				className="inline-flex rounded-lg bg-gray-100 p-1 dark:bg-gray-800"
			>
				{ranges.map((months) => (
					<button
						key={months}
						type="button"
						aria-pressed={value === months}
						onClick={() => onChange(months)}
						className={clsx(
							'min-w-10 rounded-md px-2 py-1.5 text-xs font-semibold transition',
							value === months
								? 'bg-white text-gray-900 shadow-sm dark:bg-gray-600 dark:text-white'
								: 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white',
						)}
					>
						{months}M
					</button>
				))}
			</div>
		</div>
	);
}

function AccountSelector({
	label,
	accounts,
	value,
	onChange,
}: {
	label: string;
	accounts: Account[];
	value: AccountSelection;
	onChange: (value: AccountSelection) => void;
}) {
	return (
		<div className="mb-4 sm:float-right sm:mb-0 sm:ml-4 sm:w-52">
			<span className="mb-1 block text-xs font-medium text-gray-500 dark:text-gray-400">
				Account
			</span>
			<Listbox
				aria-label={label}
				value={value}
				onChange={onChange}
				disabled={!accounts.length}
				placeholder="No accounts"
			>
				<ListboxOption value="all" className="flex gap-2">
					<span className="truncate">All accounts</span>
				</ListboxOption>
				{accounts.map((account) => (
					<ListboxOption key={account.id} value={account.id} className="flex gap-2">
						<IconView name={account.icon} className="size-4 shrink-0" aria-hidden="true" />
						<span className="truncate">{account.name}</span>
					</ListboxOption>
				))}
			</Listbox>
		</div>
	);
}
