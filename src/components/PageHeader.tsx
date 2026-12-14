import { Suspense, type ReactNode } from 'react';
import { Heading } from '@/components/base/heading';
import DateSwitcher from '@/components/date-switcher/DateSwitcher';
import DateSwitcherSkeleton from '@/components/date-switcher/DateSwitcherSkeleton';

export default function PageHeader({
	eyebrow,
	title,
	description,
	search,
	actions,
}: {
	eyebrow: string;
	title: string;
	description: string;
	search?: ReactNode;
	actions?: ReactNode;
}) {
	return (
		<div className="flex flex-col gap-4 md:flex-row md:items-stretch md:justify-between">
			<div className="min-w-0">
				<p className="mb-2 text-[11px] font-extrabold tracking-[.13em] text-amber-700 uppercase dark:text-amber-400">
					{eyebrow}
				</p>
				<Heading>{title}</Heading>
				<p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{description}</p>
			</div>
			<div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-2 gap-y-3 md:flex md:shrink-0 md:flex-col md:items-end md:justify-between md:gap-2">
				<div className="contents md:flex md:items-start md:justify-end md:gap-2">
					{search && <div className="col-span-2 min-w-0 md:w-56">{search}</div>}
					<div className="justify-self-start md:justify-self-auto">
						<Suspense fallback={<DateSwitcherSkeleton />}>
							<DateSwitcher />
						</Suspense>
					</div>
				</div>
				{actions && (
					<div className="flex items-center justify-end gap-2 self-center md:self-end">
						{actions}
					</div>
				)}
			</div>
		</div>
	);
}
