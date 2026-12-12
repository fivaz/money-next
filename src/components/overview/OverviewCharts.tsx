'use client';

import { useState } from 'react';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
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
} from 'chart.js';
import clsx from 'clsx';
import type { BudgetCategory, OverviewMonth } from '@/lib/overview/overview';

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
const currency = (rappen: number) =>
	new Intl.NumberFormat('de-CH', { style: 'currency', currency: 'CHF' }).format(rappen / 100);
const monthLabel = (month: string) =>
	new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(
		new Date(`${month}-01T00:00:00Z`),
	);
const card =
	'rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800';

export default function OverviewCharts({
	months,
	budgetMonths,
	categories,
	allocations,
}: {
	months: OverviewMonth[];
	budgetMonths: OverviewMonth[];
	categories: BudgetCategory[];
	allocations: { id: number; name: string; amount: number }[];
}) {
	const [range, setRange] = useState<(typeof ranges)[number]>(6);
	const visible = months.slice(-range);
	const visibleBudgets = budgetMonths.slice(-range);
	const labels = visible.map((item) => monthLabel(item.month));
	const totals = visible.reduce(
		(acc, month) => ({
			income: acc.income + month.income,
			expense: acc.expense + month.expense,
			delta: acc.delta + month.delta,
		}),
		{ income: 0, expense: 0, delta: 0 },
	);
	const usedCategories = categories.filter((category) =>
		visibleBudgets.some((month) => (month.budgets[category.id] || 0) > 0),
	);
	const planned = allocations.filter((budget) => budget.amount > 0);
	const hasData = visible.some((month) => month.income || month.expense);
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
	const spendingOptions: ChartOptions<'bar'> = {
		responsive: true,
		maintainAspectRatio: false,
		interaction: { mode: 'index', intersect: false },
		plugins: {
			legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8, padding: 14 } },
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
		labels,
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
	const budgetData = {
		labels,
		datasets: usedCategories.map((category) => ({
			label: category.name,
			data: visibleBudgets.map((month) => month.budgets[category.id] || 0),
			backgroundColor:
				palette[categories.findIndex((item) => item.id === category.id) % palette.length],
			borderRadius: 3,
		})),
	};
	const allocationData = {
		labels: planned.map((budget) => budget.name),
		datasets: [
			{
				data: planned.map((budget) => budget.amount),
				backgroundColor: planned.map((_, i) => palette[i % palette.length]),
				borderWidth: 0,
			},
		],
	};
	const allocationOptions: ChartOptions<'doughnut'> = {
		responsive: true,
		maintainAspectRatio: false,
		plugins: {
			legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8, padding: 14 } },
			tooltip: { callbacks: { label: (ctx) => `${ctx.label}: ${currency(ctx.parsed)}` } },
		},
	};

	return (
		<div className="space-y-5">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<p className="text-sm font-semibold text-gray-800 dark:text-gray-100">Time range</p>
					<p className="text-xs text-gray-500 dark:text-gray-400">Ending on the selected date</p>
				</div>
				<div
					role="group"
					aria-label="Overview time range"
					className="flex rounded-xl bg-gray-200/70 p-1 dark:bg-gray-800"
				>
					{ranges.map((value) => (
						<button
							type="button"
							key={value}
							aria-pressed={range === value}
							onClick={() => setRange(value)}
							className={clsx(
								'min-w-12 rounded-lg px-3 py-2 text-sm font-semibold transition',
								range === value
									? 'bg-white text-gray-900 shadow-sm dark:bg-gray-600 dark:text-white'
									: 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white',
							)}
						>
							{value}M
						</button>
					))}
				</div>
			</div>
			<div className="grid gap-3 sm:grid-cols-3">
				{[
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
							{currency(item.value)}
						</p>
					</div>
				))}
			</div>
			<section className={card} aria-labelledby="overview-trend-title">
				<h2
					id="overview-trend-title"
					className="text-lg font-semibold text-gray-900 dark:text-white"
				>
					Income, expenses and delta
				</h2>
				<p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
					Delta is income minus expenses.
				</p>
				{hasData ? (
					<div className="mt-4 h-72 sm:h-80">
						<Line
							data={trendData}
							options={commonOptions}
							aria-label="Income, expenses and delta by month"
							role="img"
						/>
					</div>
				) : (
					<p className="py-16 text-center text-sm text-gray-500">No transactions in this period.</p>
				)}
			</section>
			<section className={card} aria-labelledby="overview-budget-title">
				<h2
					id="overview-budget-title"
					className="text-lg font-semibold text-gray-900 dark:text-white"
				>
					Spending by budget
				</h2>
				<p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
					Monthly expenses grouped by budget, using reference dates when available. Includes
					transactions without a budget.
				</p>
				{usedCategories.length ? (
					<div className="mt-4 h-80 sm:h-96">
						<Bar
							data={budgetData}
							options={spendingOptions}
							aria-label="Monthly expenses by budget"
							role="img"
						/>
					</div>
				) : (
					<p className="py-16 text-center text-sm text-gray-500">No expenses in this period.</p>
				)}
			</section>
			<section className={card} aria-labelledby="overview-allocation-title">
				<h2
					id="overview-allocation-title"
					className="text-lg font-semibold text-gray-900 dark:text-white"
				>
					Planned budget allocation
				</h2>
				<p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
					Budget amounts for {monthLabel(months[months.length - 1].month)}.
				</p>
				{planned.length ? (
					<div className="mt-4 h-80 sm:h-96">
						<Doughnut
							data={allocationData}
							options={allocationOptions}
							aria-label="Planned budget allocation for selected month"
							role="img"
						/>
					</div>
				) : (
					<p className="py-16 text-center text-sm text-gray-500">
						No budget amounts for this month.
					</p>
				)}
			</section>

			<details className={card}>
				<summary className="cursor-pointer font-semibold text-gray-900 dark:text-white">
					Monthly figures
				</summary>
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
							{visible.map((month) => (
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
			<p className="text-xs leading-relaxed text-gray-500 dark:text-gray-400">
				Includes paid and unpaid transactions. Transfers between accounts are excluded. Recurring
				transactions are counted in each applicable month. Cash flow ends on the selected date;
				budget spending covers complete months, as on the Budgets page.
			</p>
		</div>
	);
}
