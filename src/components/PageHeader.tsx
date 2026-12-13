import { Suspense } from 'react';
import { Heading } from '@/components/base/heading';
import DateSwitcher from '@/components/date-switcher/DateSwitcher';
import DateSwitcherSkeleton from '@/components/date-switcher/DateSwitcherSkeleton';

export default function PageHeader({
	eyebrow,
	title,
	description,
}: {
	eyebrow: string;
	title: string;
	description: string;
}) {
	return (
		<div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
			<div>
				<p className="mb-2 text-[11px] font-extrabold tracking-[.13em] text-amber-700 uppercase dark:text-amber-400">
					{eyebrow}
				</p>
				<Heading>{title}</Heading>
				<p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{description}</p>
			</div>
			<Suspense fallback={<DateSwitcherSkeleton />}>
				<DateSwitcher />
			</Suspense>
		</div>
	);
}
