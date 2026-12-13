'use client';

import { useActualBalance, useExpectedBalance } from '@/lib/balance/balance.utils';
import { useAsOf } from '@/lib/shared/date.utils.client';

const currency = (amount: number) =>
	new Intl.NumberFormat('de-CH', { style: 'currency', currency: 'CHF' }).format(amount / 100);

export default function SourceSummary() {
	const asOf = useAsOf();
	const actual = useActualBalance(asOf);
	const { data: expected } = useExpectedBalance(asOf);
	const difference = expected !== undefined && actual !== undefined ? expected - actual : undefined;
	const metrics = [
		{
			label: 'Expected balance',
			value: expected,
			note: 'Based on sources through the selected date',
		},
		{ label: 'Actual balance', value: actual, note: 'Across your accounts' },
		{ label: 'Difference', value: difference, note: 'Expected minus actual' },
	];
	return (
		<div className="grid gap-4 sm:grid-cols-3">
			{metrics.map((metric) => (
				<div
					key={metric.label}
					className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_4px_16px_#1f293708] dark:border-slate-700 dark:bg-[#1e2a38]"
				>
					<p className="text-sm font-medium text-slate-500 dark:text-slate-400">{metric.label}</p>
					<p className="mt-3 text-xl font-bold tracking-tight text-slate-800 tabular-nums dark:text-white">
						{metric.value === undefined ? '—' : currency(metric.value)}
					</p>
					<p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{metric.note}</p>
				</div>
			))}
		</div>
	);
}
