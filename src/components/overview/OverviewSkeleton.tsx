import { Skeleton } from '@/components/Skeleton';

const card =
	'rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_4px_16px_#1f293708] dark:border-slate-700 dark:bg-[#1e2a38]';

export function ChartPlaceholder({ className = '' }: { className?: string }) {
	return (
		<div
			aria-hidden="true"
			className={`relative mt-4 h-64 overflow-hidden rounded-lg border-b border-l border-slate-200 bg-[repeating-linear-gradient(to_bottom,transparent_0,transparent_calc(25%-1px),#e2e8f0_calc(25%-1px),#e2e8f0_25%)] motion-reduce:animate-none dark:border-slate-700 dark:bg-[repeating-linear-gradient(to_bottom,transparent_0,transparent_calc(25%-1px),#334155_calc(25%-1px),#334155_25%)] ${className}`}
		>
			<Skeleton className="absolute inset-x-8 bottom-1/3 h-1 w-2/3" />
		</div>
	);
}

export function ForecastPlaceholder() {
	return (
		<div role="status" aria-label="Loading funding forecast">
			<div aria-hidden="true" className="mt-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
				{Array.from({ length: 4 }, (_, i) => (
					<div key={i} className="space-y-2 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/40">
						<Skeleton className="h-3 w-24" />
						<Skeleton className="h-5 w-20" />
					</div>
				))}
			</div>
			<ChartPlaceholder className="sm:h-80" />
			<span className="sr-only">Loading funding forecast…</span>
		</div>
	);
}

function ChartCard({ pie = false, className = '' }: { pie?: boolean; className?: string }) {
	return (
		<div className={`${card} ${className}`}>
			<div className="flex flex-wrap justify-between gap-4">
				<div className="space-y-3">
					<Skeleton className="h-5 w-48" />
					<Skeleton className="h-3 w-56 max-w-full" />
				</div>
				<Skeleton className="h-9 w-40 rounded-lg" />
			</div>
			{pie ? (
				<Skeleton className="mx-auto mt-8 size-48 rounded-full sm:size-56" />
			) : (
				<ChartPlaceholder className="sm:h-80" />
			)}
		</div>
	);
}

export default function OverviewSkeleton() {
	return (
		<div role="status" aria-label="Loading overview" className="space-y-5">
			<div aria-hidden="true" className="space-y-5">
				<div className="flex flex-wrap justify-between gap-4">
					<div className="space-y-2">
						<Skeleton className="h-3 w-24" />
						<Skeleton className="h-3 w-40" />
					</div>
					<Skeleton className="h-10 w-52 rounded-xl" />
				</div>
				<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
					{Array.from({ length: 4 }, (_, i) => (
						<div key={i} className={`${card} space-y-3`}>
							<Skeleton className="h-3 w-24" />
							<Skeleton className="h-6 w-32" />
						</div>
					))}
				</div>
				<div className="grid gap-5 lg:grid-cols-5">
					<ChartCard className="lg:col-span-3" />
					<ChartCard pie className="lg:col-span-2" />
					<ChartCard className="lg:col-span-5" />
					<ChartCard className="lg:col-span-5" />
				</div>
				<div className={card}>
					<Skeleton className="h-5 w-48" />
					<ForecastPlaceholder />
				</div>
				<div className="grid gap-5 lg:grid-cols-2">
					{Array.from({ length: 2 }, (_, i) => (
						<div key={i} className={`${card} space-y-4`}>
							<Skeleton className="h-5 w-36" />
							{Array.from({ length: 3 }, (_, j) => (
								<Skeleton key={j} className="h-10 w-full rounded-lg" />
							))}
						</div>
					))}
				</div>
			</div>
			<span className="sr-only">Loading overview…</span>
		</div>
	);
}
