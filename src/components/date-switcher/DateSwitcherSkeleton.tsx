'use client';
import { Calendar1Icon, ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { Skeleton } from '@/components/Skeleton';

type DateSwitcherClientProps = {};
export default function DateSwitcherSkeleton({}: DateSwitcherClientProps) {
	return (
		<div className="relative inline-flex h-11 items-stretch overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xs md:h-9 dark:border-slate-700 dark:bg-slate-900">
			<button
				disabled
				type="button"
				aria-label="Previous month"
				className="flex w-8 items-center justify-center text-slate-400 md:w-9"
			>
				<ChevronLeftIcon className="size-5" aria-hidden="true" />
			</button>
			<button
				disabled
				type="button"
				aria-label="Selected date"
				className="flex items-center gap-1.5"
			>
				<Calendar1Icon className="size-4 text-slate-400" aria-hidden="true" />
				<Skeleton className="w-20" />
			</button>
			<button
				disabled
				type="button"
				aria-label="Next month"
				className="flex w-8 items-center justify-center text-slate-400 md:w-9"
			>
				<ChevronRightIcon className="size-5" aria-hidden="true" />
			</button>
		</div>
	);
}
