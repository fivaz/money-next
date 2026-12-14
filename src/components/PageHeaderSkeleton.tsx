import { Heading } from '@/components/base/heading';
import DateSwitcherSkeleton from '@/components/date-switcher/DateSwitcherSkeleton';
import { Skeleton } from '@/components/Skeleton';

type Props = {
	eyebrow: string;
	title: string;
	description: string;
	search?: boolean;
	actions?: boolean;
};

export default function PageHeaderSkeleton({
	eyebrow,
	title,
	description,
	search,
	actions,
}: Props) {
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
					{search && <Skeleton className="col-span-2 h-11 w-full rounded-lg md:h-9 md:w-56" />}
					<div className="justify-self-start md:justify-self-auto">
						<DateSwitcherSkeleton />
					</div>
				</div>
				{actions && (
					<div className="flex gap-2 self-center md:self-end">
						<Skeleton className="h-11 w-11 rounded-lg md:h-9 md:w-32" />
					</div>
				)}
			</div>
		</div>
	);
}
