import Link from 'next/link';
import IconView from '@/components/icon-picker/IconView';
import type { Budget } from '@/lib/budget/budget.model';
import type { Transaction } from '@/lib/transaction/transaction.model';
import { sumTransactions } from '@/lib/transaction/transaction.utils';

const currency = (amount: number) =>
	new Intl.NumberFormat('de-CH', { style: 'currency', currency: 'CHF' }).format(amount / 100);
const card =
	'rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_4px_16px_#1f293708] dark:border-slate-700 dark:bg-[#1e2a38]';

export default function OverviewDetails({
	transactions,
	budgets,
	asOf,
	timezone,
}: {
	transactions: Transaction[];
	budgets: Budget[];
	asOf: string;
	timezone: string;
}) {
	const isoDate = new Intl.DateTimeFormat('en-CA', {
		timeZone: timezone,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
	});
	const displayDate = new Intl.DateTimeFormat('en', {
		timeZone: timezone,
		day: 'numeric',
		month: 'short',
	});
	const recent = transactions
		.filter((transaction) => isoDate.format(new Date(transaction.date)) <= asOf)
		.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
		.slice(0, 5);
	const query = `?asOf=${encodeURIComponent(asOf)}`;
	return (
		<div className="grid gap-5 lg:grid-cols-5">
			<section className={`${card} lg:col-span-3`} aria-labelledby="recent-activity-title">
				<div className="flex items-start justify-between gap-3">
					<div>
						<h2 id="recent-activity-title" className="font-semibold text-slate-800 dark:text-white">
							Recent activity
						</h2>
						<p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
							Your latest transactions across accounts
						</p>
					</div>
					<Link
						className="shrink-0 text-sm font-semibold text-amber-700 hover:underline dark:text-amber-400"
						href={`/${query}`}
					>
						View all
					</Link>
				</div>
				{recent.length ? (
					<ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-700">
						{recent.map((transaction) => (
							<li key={transaction.id} className="flex items-center gap-3 py-3">
								<span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
									<IconView
										className="size-5"
										name={transaction.budget?.icon ?? transaction.account.icon}
									/>
								</span>
								<div className="min-w-0 flex-1">
									<p className="truncate text-sm font-semibold text-slate-800 dark:text-white">
										{transaction.description || transaction.budget?.name || 'Transaction'}
									</p>
									<p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
										{transaction.account.name} · {displayDate.format(new Date(transaction.date))}
									</p>
								</div>
								<span className="shrink-0 text-sm font-semibold tabular-nums">
									{currency(transaction.amount)}
								</span>
							</li>
						))}
					</ul>
				) : (
					<p className="py-8 text-center text-sm text-slate-500">No recent transactions.</p>
				)}
			</section>
			<section className={`${card} lg:col-span-2`} aria-labelledby="budget-snapshot-title">
				<div className="flex items-start justify-between gap-3">
					<div>
						<h2 id="budget-snapshot-title" className="font-semibold text-slate-800 dark:text-white">
							Budget snapshot
						</h2>
						<p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
							For the selected month
						</p>
					</div>
					<Link
						className="shrink-0 text-sm font-semibold text-amber-700 hover:underline dark:text-amber-400"
						href={`/budgets${query}`}
					>
						View all
					</Link>
				</div>
				{budgets.length ? (
					<ul className="mt-5 space-y-4">
						{budgets.slice(0, 5).map((budget) => {
							const spent = Math.abs(Math.min(0, sumTransactions(transactions, budget.id, asOf)));
							const available = budget.amount + (budget.accumulativeAmount || 0);
							const percentage =
								available > 0 ? Math.min(100, (spent / available) * 100) : spent ? 100 : 0;
							return (
								<li key={budget.id}>
									<div className="flex items-center justify-between gap-3 text-sm">
										<span className="truncate font-semibold">{budget.name}</span>
										<span className="shrink-0 text-xs text-slate-500 tabular-nums dark:text-slate-400">
											{currency(spent)} / {currency(available)}
										</span>
									</div>
									<div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700">
										<div
											className={`h-full rounded-full ${spent > available ? 'bg-red-600' : 'bg-amber-400'}`}
											style={{ width: `${percentage}%` }}
										/>
									</div>
								</li>
							);
						})}
					</ul>
				) : (
					<p className="py-8 text-center text-sm text-slate-500">No budgets for this month.</p>
				)}
			</section>
		</div>
	);
}
