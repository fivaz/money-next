import PageHeaderSkeleton from '@/components/PageHeaderSkeleton';
import { Skeleton } from '@/components/Skeleton';

export default function SourcesPageSkeleton() {
	return (
		<main className="flex flex-col gap-5">
			<PageHeaderSkeleton
				eyebrow="Plan what comes in"
				title="Sources"
				description="Track expected income as it changes over time."
				actions
			/>
			<p className="text-sm text-gray-500 dark:text-gray-400">
				Showing the latest value for each source on or before the selected date.
			</p>
			<div role="status" aria-label="Loading sources" className="space-y-5">
				<div aria-hidden="true" className="grid gap-4 sm:grid-cols-3">
					{Array.from({ length: 3 }, (_, i) => (
						<div
							key={i}
							className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-[#1e2a38]"
						>
							<Skeleton className="h-3 w-28" />
							<Skeleton className="h-6 w-32" />
							<Skeleton className="h-2.5 w-40" />
						</div>
					))}
				</div>
				<div aria-hidden="true" className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
					{Array.from({ length: 3 }, (_, i) => (
						<div
							key={i}
							className="space-y-4 rounded-2xl border border-slate-200 bg-white p-[18px] dark:border-slate-700 dark:bg-[#1e2a38]"
						>
							<div className="flex items-center gap-3">
								<Skeleton className="size-[34px] rounded-[10px]" />
								<Skeleton className="h-3 w-28" />
							</div>
							<Skeleton className="h-6 w-32" />
							<Skeleton className="h-2.5 w-24" />
							<Skeleton className="h-2.5 w-36" />
						</div>
					))}
				</div>
				<span className="sr-only">Loading sources…</span>
			</div>
		</main>
	);
}
