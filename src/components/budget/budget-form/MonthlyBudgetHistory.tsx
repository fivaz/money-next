'use client';

import { ChevronRightIcon, XIcon } from 'lucide-react';
import { formatChf } from '@/lib/shared/utils';

import type { MonthlyBudgetAmount } from '@/lib/budget/monthly-budget';

export function monthLabel(month: string): string {
	const [year, value] = month.slice(0, 7).split('-').map(Number);
	return new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(
		new Date(Date.UTC(year, value - 1, 1)),
	);
}

export default function MonthlyBudgetHistory({
	entries,
	selectedMonth,
	onSelect,
	onRemove,
}: {
	entries: MonthlyBudgetAmount[];
	selectedMonth: string;
	onSelect: (month: string) => void;
	onRemove: (month: string) => void;
}) {
	const sorted = [...entries].sort((a, b) => b.effectiveMonth.localeCompare(a.effectiveMonth));
	return (
		<details className="group border-t border-slate-200 pt-2 dark:border-[#2a2d36]">
			<summary className="flex cursor-pointer list-none items-center justify-between py-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
				<span className="flex items-center gap-1.5">
					<ChevronRightIcon className="size-3.5 transition-transform group-open:rotate-90" />
					Amount history ({sorted.length} {sorted.length === 1 ? 'month' : 'months'})
				</span>
				<span className="text-[11px] group-open:hidden">Click to inspect</span>
			</summary>
			<div className="mt-2 max-h-32 space-y-1 overflow-y-auto">
				{sorted.length === 0 ? (
					<p className="px-2 py-1.5 text-xs text-slate-500">No monthly changes yet.</p>
				) : (
					sorted.map((entry) => (
						<div
							key={entry.effectiveMonth}
							className={`flex items-center rounded-md ${entry.effectiveMonth.slice(0, 7) === selectedMonth ? 'bg-sky-50 dark:bg-sky-950/40' : 'bg-white/60 dark:bg-white/[0.03]'}`}
						>
							<button
								type="button"
								onClick={() => onSelect(entry.effectiveMonth.slice(0, 7))}
								className="flex min-w-0 flex-1 items-center justify-between gap-2 px-2.5 py-2 text-left text-xs text-slate-700 hover:text-sky-700 dark:text-slate-200 dark:hover:text-sky-300"
							>
								<span className="font-medium">{monthLabel(entry.effectiveMonth)}</span>
								<span className="font-semibold tabular-nums">{formatChf(entry.amount)}</span>
							</button>
							<button
								type="button"
								aria-label={`Remove amount change for ${monthLabel(entry.effectiveMonth)}`}
								onClick={() => onRemove(entry.effectiveMonth)}
								className="rounded-md p-2 text-slate-400 hover:text-red-600 dark:hover:text-red-400"
							>
								<XIcon className="size-3.5" />
							</button>
						</div>
					))
				)}
			</div>
		</details>
	);
}
