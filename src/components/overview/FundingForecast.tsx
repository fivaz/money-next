'use client';

import { formatChf } from '@/lib/shared/utils';

import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { Line } from 'react-chartjs-2';
import {
	Chart as ChartJS,
	LinearScale,
	LineElement,
	PointElement,
	Tooltip,
	Legend,
	type ChartData,
	type ChartOptions,
	type Plugin,
} from 'chart.js';
import clsx from 'clsx';
import type { Account } from '@/lib/account/account.model';
import {
	accountBalanceHistoryKey,
	combinedBalanceHistoryKey,
	fetchAccountBalanceHistory,
	fetchCombinedBalanceHistory,
} from '@/lib/overview/balance-history';
import {
	forecastWindow,
	fundingForecast,
	type ForecastTransaction,
} from '@/lib/overview/funding-forecast';
import { Listbox, ListboxOption } from '@/components/base/listbox';
import IconView from '@/components/icon-picker/IconView';
import { ForecastPlaceholder } from '@/components/overview/OverviewSkeleton';

ChartJS.register(LinearScale, LineElement, PointElement, Tooltip, Legend);
const money = (n: number) => `${n < 0 ? '− ' : ''}${formatChf(Math.abs(n))}`;
const dateLabel = (s: string) =>
	new Intl.DateTimeFormat('en', {
		day: 'numeric',
		month: 'short',
		year: 'numeric',
		timeZone: 'UTC',
	}).format(new Date(`${s}T00:00:00Z`));
const timestamp = (s: string) => Date.parse(`${s}T00:00:00Z`);
// Positions use the user's local wall-clock date and time on a UTC-linear axis.
const eventTimestamp = (date: string, time: string) => Date.parse(`${date}T${time}Z`);
const endOfDay = (date: string) => timestamp(date) + 86_400_000 - 1;
const hint = 'text-sm text-slate-500 dark:text-slate-400';

async function fetchTransactions(url: string): Promise<ForecastTransaction[]> {
	const response = await fetch(url);
	if (!response.ok) throw new Error('Could not load forecast transactions');
	const data: unknown = await response.json();
	if (!Array.isArray(data)) throw new Error('Invalid forecast transactions');
	return data as ForecastTransaction[];
}

export default function FundingForecast({
	accounts,
	asOf,
	timezone,
}: {
	accounts: Account[];
	asOf: string;
	timezone: string;
}) {
	const [accountId, setAccountId] = useState<number | 'all' | null>(accounts[0]?.id ?? null);
	const accountIds = useMemo(() => accounts.map((account) => account.id), [accounts]);
	const selected =
		accountId === 'all' && accounts.length
			? 'all'
			: (accounts.find((account) => account.id === accountId)?.id ?? accounts[0]?.id ?? null);
	const [range, setRange] = useState(12);
	const { historyStart, openingDate, end } = forecastWindow(asOf, range);
	const dates = useMemo(() => [openingDate, asOf], [openingDate, asOf]);
	const url = selected
		? `/api/transactions/overview?from=${encodeURIComponent(historyStart)}&through=${encodeURIComponent(end)}`
		: null;
	const {
		data: transactions,
		error: transactionError,
		mutate: retryTransactions,
	} = useSWR(url, fetchTransactions);
	const {
		data: balances,
		error: balanceError,
		mutate: retryBalances,
	} = useSWR(
		selected === null
			? null
			: selected === 'all'
				? combinedBalanceHistoryKey(accountIds, dates)
				: accountBalanceHistoryKey(selected, dates),
		([, scope, values]: readonly [string, number | readonly number[], readonly string[]]) =>
			typeof scope === 'number'
				? fetchAccountBalanceHistory(scope, values)
				: fetchCombinedBalanceHistory(scope, values),
	);
	const model = useMemo(
		() =>
			selected !== null && transactions && balances
				? fundingForecast(
						transactions,
						selected,
						historyStart,
						asOf,
						end,
						balances[0],
						balances[1],
						timezone,
						selected === 'all' ? accountIds : undefined,
					)
				: null,
		[selected, transactions, balances, historyStart, asOf, end, timezone, accountIds],
	);
	const graph = useMemo((): ChartData<'line', { x: number; y: number }[]> | null => {
		if (!model || !balances) return null;
		const actual = [{ x: timestamp(historyStart), y: balances[0] }];
		if (model.historyMatches) {
			for (const point of model.history.points)
				actual.push(
					{ x: eventTimestamp(point.date, point.time), y: point.before },
					{ x: eventTimestamp(point.date, point.time), y: point.after },
				);
		}
		actual.push({ x: endOfDay(asOf), y: balances[1] });
		const projected = [{ x: endOfDay(asOf), y: balances[1] }];
		for (const point of model.projected.points)
			projected.push(
				{ x: eventTimestamp(point.date, point.time), y: point.before },
				{ x: eventTimestamp(point.date, point.time), y: point.after },
			);
		projected.push({ x: endOfDay(end), y: model.projected.balance });
		return {
			datasets: [
				{
					label: 'Actual balance',
					data: actual,
					borderColor: '#2e987d',
					backgroundColor: '#2e987d',
					// Disconnected markers avoid inventing a path when account history differs.
					showLine: model.historyMatches,
					pointRadius: model.historyMatches ? 0 : 4,
					borderWidth: 2.5,
					tension: 0,
				},
				{
					label: 'Projected balance',
					data: projected,
					borderColor: '#2e987d',
					backgroundColor: '#2e987d',
					borderDash: [6, 4],
					pointRadius: 0,
					borderWidth: 2.5,
					tension: 0,
				},
				{
					label: 'Zero balance',
					data: [
						{ x: timestamp(historyStart), y: 0 },
						{ x: endOfDay(end), y: 0 },
					],
					borderColor: '#d6a338',
					backgroundColor: '#d6a338',
					borderDash: [3, 4],
					pointRadius: 0,
					borderWidth: 1.5,
				},
			],
		};
	}, [model, balances, historyStart, asOf, end]);
	const selectedDateMarker = useMemo<Plugin<'line'>>(
		() => ({
			id: 'fundingSelectedDate',
			beforeDatasetsDraw(chart) {
				const { chartArea, ctx, scales } = chart;
				if (!chartArea || !scales.x) return;
				const x = scales.x.getPixelForValue(endOfDay(asOf));
				if (x < chartArea.left || x > chartArea.right) return;
				ctx.save();
				ctx.strokeStyle = '#94a3b8';
				ctx.lineWidth = 1;
				ctx.setLineDash([3, 4]);
				ctx.beginPath();
				ctx.moveTo(x, chartArea.top);
				ctx.lineTo(x, chartArea.bottom);
				ctx.stroke();
				ctx.restore();
			},
		}),
		[asOf],
	);
	const options: ChartOptions<'line'> = {
		responsive: true,
		maintainAspectRatio: false,
		animation: false,
		parsing: false,
		interaction: { mode: 'nearest', intersect: false },
		plugins: {
			legend: { position: 'bottom', labels: { boxWidth: 20, padding: 16 } },
			tooltip: {
				callbacks: {
					title: (ctx) => dateLabel(new Date(ctx[0].parsed.x).toISOString().slice(0, 10)),
					label: (ctx) => `${ctx.dataset.label}: ${money(ctx.parsed.y)}`,
				},
			},
		},
		scales: {
			x: {
				type: 'linear',
				min: timestamp(historyStart),
				max: endOfDay(end),
				grid: { display: false },
				ticks: {
					maxTicksLimit: 6,
					callback: (v) =>
						new Intl.DateTimeFormat('en', {
							month: 'short',
							year: 'numeric',
							timeZone: 'UTC',
						}).format(new Date(Number(v))),
				},
			},
			y: { ticks: { callback: (v) => money(Number(v)) }, grid: { color: 'rgba(148,163,184,.14)' } },
		},
	};
	return (
		<section
			className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_4px_16px_#1f293708] dark:border-slate-700 dark:bg-[#1e2a38]"
			aria-labelledby="funding-title"
		>
			<div className="flex flex-wrap items-start justify-between gap-4">
				<div>
					<p className="text-xs font-bold tracking-widest text-amber-600 uppercase">Plan ahead</p>
					<h2
						id="funding-title"
						className="mt-1 text-lg font-semibold text-slate-900 dark:text-white"
					>
						Funding forecast
					</h2>
					<p className={`mt-1 ${hint}`}>
						See how existing transactions affect the selected balance over time.
					</p>
				</div>
			</div>
			{!selected ? (
				<p className="py-10 text-center text-sm text-slate-500">
					Add an account to view a forecast.
				</p>
			) : (
				<>
					<div className="mt-5 flex flex-wrap items-end justify-between gap-3">
						<div className="w-full sm:w-64">
							<span className="mb-1 block text-sm font-semibold text-slate-700 dark:text-slate-200">
								Account
							</span>
							<Listbox
								aria-label="Account for funding forecast"
								value={selected}
								onChange={(value) =>
									setAccountId(value === 'all' ? 'all' : typeof value === 'number' ? value : null)
								}
							>
								<ListboxOption value="all">All accounts</ListboxOption>
								{accounts.map((account) => (
									<ListboxOption key={account.id} value={account.id}>
										<span className="flex items-center gap-2">
											<IconView name={account.icon} className="size-4 text-amber-600" />
											{account.name}
										</span>
									</ListboxOption>
								))}
							</Listbox>
						</div>
						<div>
							<p className="mb-1 text-sm font-semibold text-slate-700 dark:text-slate-200">
								Time range
							</p>
							<div
								className="flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800"
								role="group"
								aria-label="Funding forecast time range"
							>
								{[6, 12, 18].map((n) => (
									<button
										key={n}
										type="button"
										aria-pressed={range === n}
										onClick={() => setRange(n)}
										className={clsx(
											'rounded-lg px-3 py-1.5 text-sm font-semibold',
											range === n
												? 'bg-white text-slate-900 shadow-sm dark:bg-slate-600 dark:text-white'
												: 'text-slate-500 dark:text-slate-400',
										)}
									>
										{n}M
									</button>
								))}
							</div>
						</div>
					</div>
					{transactionError || balanceError ? (
						<p role="alert" className="mt-5 text-sm text-red-600">
							Could not load forecast.{' '}
							<button
								className="font-semibold underline"
								onClick={() => {
									void retryTransactions();
									void retryBalances();
								}}
							>
								Retry
							</button>
						</p>
					) : !model || !graph || !balances ? (
						<ForecastPlaceholder />
					) : (
						<>
							<div className="mt-5 grid grid-cols-2 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 xl:grid-cols-4 dark:border-slate-700 dark:bg-slate-800/40">
								{[
									['Balance on selected date', money(balances[1])],
									['Incoming', money(model.incoming)],
									['Outgoing', money(model.outgoing)],
									['Projected balance', money(model.projected.balance)],
								].map(([name, value]) => (
									<div
										key={name}
										className="border-slate-200 p-3 not-last:border-r dark:border-slate-700"
									>
										<p className="text-xs font-medium text-slate-500">{name}</p>
										<p className="mt-1 font-semibold text-slate-900 tabular-nums dark:text-white">
											{value}
										</p>
									</div>
								))}
							</div>
							<p className="mt-5 text-xs text-slate-500 dark:text-slate-400">
								History from {dateLabel(historyStart)} · Selected date {dateLabel(asOf)} · Forecast
								through {dateLabel(end)}
							</p>
							<div className="mt-3 h-64 sm:h-80">
								<Line
									key={`${asOf}-${range}`}
									data={graph}
									options={options}
									plugins={[selectedDateMarker]}
									aria-label="Actual and projected account balance from transactions"
									role="img"
								/>
							</div>
							<div
								className={clsx(
									'mt-4 rounded-xl p-3 text-sm',
									model.lowest < 0
										? 'bg-rose-50 text-rose-800 dark:bg-rose-950/30 dark:text-rose-200'
										: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200',
								)}
							>
								{!model.future.length ? (
									'No future transactions are recorded for this account in the selected range.'
								) : model.lowest < 0 ? (
									<>
										<strong>Balance falls below zero.</strong> The lowest projected balance is{' '}
										{money(model.lowest)}.
									</>
								) : (
									<>
										<strong>Balance stays at or above zero</strong> for the recorded transactions in
										this range. Lowest projected balance: {money(model.lowest)}.
									</>
								)}
							</div>
							{model.future.length > 0 && (
								<details className="mt-4 rounded-xl border border-slate-200 dark:border-slate-700">
									<summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
										View projected transactions ({model.future.length})
									</summary>
									<div className="max-h-80 overflow-auto border-t border-slate-200 dark:border-slate-700">
										<table className="w-full min-w-[32rem] text-left text-sm">
											<caption className="sr-only">
												Projected transactions and resulting balances
											</caption>
											<thead className="text-xs text-slate-500">
												<tr>
													<th scope="col" className="px-4 py-2">
														Date and time
													</th>
													<th scope="col" className="px-4 py-2">
														Transaction
													</th>
													<th scope="col" className="px-4 py-2 text-right">
														Change
													</th>
													<th scope="col" className="px-4 py-2 text-right">
														Balance
													</th>
												</tr>
											</thead>
											<tbody className="divide-y divide-slate-100 dark:divide-slate-700">
												{model.future.map((event, index) => (
													<tr key={`${event.transaction.id}-${event.date}`}>
														<td className="px-4 py-2 whitespace-nowrap text-slate-500">
															{dateLabel(event.date)} · {event.time.slice(0, 5)}
														</td>
														<th
															scope="row"
															className="px-4 py-2 font-medium text-slate-700 dark:text-slate-200"
														>
															{event.transaction.description || 'Transaction'}
														</th>
														<td className="px-4 py-2 text-right whitespace-nowrap tabular-nums">
															{event.amount > 0 ? '+ ' : ''}
															{money(event.amount)}
														</td>
														<td className="px-4 py-2 text-right font-semibold whitespace-nowrap tabular-nums">
															{money(model.projected.points[index].after)}
														</td>
													</tr>
												))}
											</tbody>
										</table>
									</div>
								</details>
							)}
							<p className="mt-4 text-xs text-slate-500">
								Based on transactions already in Money through {dateLabel(end)}. The past includes
								paid transactions; the projection includes future-dated transactions, paid or
								unpaid. Recurring transactions are counted monthly, and same-day changes follow
								their recorded times. Transfers between included accounts cancel out. Past unpaid
								transactions are not included.
							</p>
							{!model.historyMatches && (
								<p className="mt-2 text-xs text-amber-700 dark:text-amber-400">
									Daily history could not be reconciled with the account balance, so only the
									opening and selected-date balances are shown as separate points.
								</p>
							)}
						</>
					)}
				</>
			)}
		</section>
	);
}
