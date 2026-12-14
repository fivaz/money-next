import { Skeleton } from '@/components/Skeleton';
import { TransactionRowsSkeleton } from '@/components/transaction/TransactionListSkeleton';

export default function AccountListSkeleton() {
	return (
		<div className="space-y-4" role="status" aria-label="Loading accounts">
			{Array.from({ length: 2 }, (_, index) => (
				<div
					key={index}
					className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_4px_16px_#1f293708] dark:border-slate-700 dark:bg-[#1e2a38]"
				>
					<div
						aria-hidden="true"
						className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-[#f7f9fb] p-4 dark:border-slate-700 dark:bg-[#253243]"
					>
						<div className="flex items-center gap-2">
							<Skeleton className="h-5 w-3" />
							<Skeleton className="size-10 rounded-xl" />
							<Skeleton className="h-3 w-28" />
						</div>
						<div className="flex items-center gap-2">
							<Skeleton className="h-4 w-20" />
							<Skeleton className="h-9 w-24 rounded-lg" />
						</div>
					</div>
					<TransactionRowsSkeleton count={2} />
				</div>
			))}
			<span className="sr-only">Loading accounts…</span>
		</div>
	);
}
