import { Skeleton } from '@/components/Skeleton';

export default function BudgetListSkeleton() {
	return (
		<div role="status" aria-label="Loading budgets" className="space-y-4">
			<div
				aria-hidden="true"
				className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-[#1e2a38]"
			>
				<Skeleton className="h-5 w-24" />
				<Skeleton className="h-5 w-24" />
				<Skeleton className="h-5 w-24" />
			</div>
			<div aria-hidden="true" className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
				{Array.from({ length: 4 }, (_, index) => (
					<div
						key={index}
						className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_4px_16px_#1f293708] dark:border-slate-700 dark:bg-[#1e2a38]"
					>
						<div className="flex flex-wrap items-center justify-between gap-3">
							<div className="flex items-center gap-2">
								<Skeleton className="h-5 w-3" />
								<Skeleton className="size-10 rounded-xl" />
								<Skeleton className="h-3 w-24" />
							</div>
							<Skeleton className="h-8 w-28 rounded-lg" />
						</div>
						<Skeleton className="h-3 w-full" />
						<Skeleton className="mx-auto h-3 w-5" />
					</div>
				))}
			</div>
			<span className="sr-only">Loading budgets…</span>
		</div>
	);
}
