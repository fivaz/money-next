import { Skeleton } from '@/components/Skeleton';

export function TransactionRowsSkeleton({ count = 3 }: { count?: number }) {
	return (
		<div role="status" aria-label="Loading transactions">
			<ul
				aria-hidden="true"
				className="divide-y divide-slate-100 px-4 sm:px-5 dark:divide-slate-700"
			>
				{Array.from({ length: count }, (_, index) => (
					<li key={index} className="flex items-center gap-2 py-3.5 sm:gap-3">
						<Skeleton className="hidden h-3 w-28 shrink-0 sm:block" />
						<Skeleton className="size-9 shrink-0 rounded-[10px]" />
						<div className="min-w-0 flex-1 space-y-2">
							<Skeleton className="h-3 w-2/3 max-w-40" />
							<Skeleton className="h-2.5 w-20" />
						</div>
						<div className="space-y-2">
							<Skeleton className="h-3 w-16 sm:w-20" />
							<Skeleton className="ml-auto h-2 w-12" />
						</div>
						<Skeleton className="size-8 shrink-0 rounded-lg" />
					</li>
				))}
			</ul>
			<span className="sr-only">Loading transactions…</span>
		</div>
	);
}

export default function TransactionListSkeleton() {
	return (
		<div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-[#1e2a38]">
			<TransactionRowsSkeleton count={5} />
		</div>
	);
}
