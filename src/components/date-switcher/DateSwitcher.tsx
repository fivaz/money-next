'use client';
import { addMonths, format, isSameMonth, lastDayOfMonth, subMonths } from 'date-fns';
import { Calendar1Icon, ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { getISODate, parseISODate } from '@/lib/shared/date.utils';

import { getParamsDate } from '@/lib/shared/date.utils.client';

type DateSwitcherClientProps = {};
export default function DateSwitcher({}: DateSwitcherClientProps) {
	const router = useRouter();
	const pathname = usePathname();
	const searchParams = useSearchParams();
	const asOf = getParamsDate(searchParams);

	const date = useMemo(() => parseISODate(asOf), [asOf]);

	const dateInput = useRef<HTMLInputElement>(null);
	const anchor = useRef<HTMLDivElement>(null);
	const [floating, setFloating] = useState(false);

	useEffect(() => {
		const element = anchor.current;
		if (!element) return;
		const update = () => setFloating(element.getBoundingClientRect().bottom <= 0);
		update();
		if (typeof IntersectionObserver === 'undefined') {
			window.addEventListener('scroll', update, { passive: true });
			window.addEventListener('resize', update);
			return () => {
				window.removeEventListener('scroll', update);
				window.removeEventListener('resize', update);
			};
		}
		const observer = new IntersectionObserver(([entry]) => {
			setFloating(entry.boundingClientRect.bottom <= 0);
		});
		observer.observe(element);
		return () => observer.disconnect();
	}, []);

	const formattedDate = useMemo(() => format(date, 'dd MMM yyyy'), [date]);

	const handlePrevMonth = () => {
		const target = subMonths(date, 1);

		const newDate = isSameMonth(target, new Date())
			? new Date() // keep today
			: lastDayOfMonth(target); // otherwise last day of month

		changeRoute(newDate);
	};

	const handleNextMonth = () => {
		const target = addMonths(date, 1);

		const newDate = isSameMonth(target, new Date())
			? new Date() // keep today
			: lastDayOfMonth(target);

		changeRoute(newDate);
	};

	const changeRoute = (date: Date) => {
		const params = new URLSearchParams(searchParams.toString());
		params.set('asOf', getISODate(date));

		router.push(`${pathname}?${params.toString()}`, { scroll: false });
	};

	const handleDateChange = (e: ChangeEvent<HTMLInputElement>) => {
		const newDate = parseISODate(e.target.value);
		if (!isNaN(newDate.getTime())) {
			changeRoute(newDate);
		}
	};

	const showDatePicker = () => {
		if (dateInput.current) {
			dateInput.current.showPicker();
		}
	};

	return (
		<div ref={anchor} className="inline-grid align-top">
			{/* Preserve the header's dimensions while the real control is floating. */}
			<span
				aria-hidden="true"
				className="invisible col-start-1 row-start-1 inline-flex h-11 items-stretch border md:h-9"
			>
				<span className="w-8 md:w-9" />
				<span className="flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap">
					<Calendar1Icon className="size-4" />
					<span>{formattedDate}</span>
				</span>
				<span className="w-8 md:w-9" />
			</span>
			<div
				className={clsx(
					'col-start-1 row-start-1 inline-flex h-11 items-stretch overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xs md:h-9 dark:border-slate-700 dark:bg-slate-900',
					floating
						? 'fixed top-[calc(env(safe-area-inset-top)+0.75rem)] right-4 z-20 shadow-lg sm:right-6 lg:right-8'
						: 'relative',
				)}
			>
				<button
					onClick={handlePrevMonth}
					type="button"
					className="flex w-8 items-center justify-center text-slate-400 hover:bg-slate-50 hover:text-slate-600 focus-visible:outline-2 focus-visible:outline-amber-500 md:w-9 dark:text-slate-400 dark:hover:bg-slate-800"
				>
					<span className="sr-only">Previous month</span>
					<ChevronLeftIcon className="size-5" aria-hidden="true" />
				</button>
				<button
					onClick={showDatePicker}
					type="button"
					className="flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-amber-500 dark:text-slate-200 dark:hover:bg-slate-800"
				>
					<Calendar1Icon className="size-4 text-slate-400" aria-hidden="true" />
					<span>{formattedDate}</span>
				</button>
				<input
					ref={dateInput}
					type="date"
					aria-label="Select date"
					tabIndex={-1}
					value={getISODate(date)}
					onChange={(e) => handleDateChange(e)}
					className="pointer-events-none absolute opacity-0"
				/>
				<button
					onClick={handleNextMonth}
					type="button"
					className="flex w-8 items-center justify-center text-slate-400 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-amber-500 md:w-9 dark:text-slate-400 dark:hover:bg-slate-800"
				>
					<span className="sr-only">Next month</span>
					<ChevronRightIcon className="size-5" aria-hidden="true" />
				</button>
			</div>
		</div>
	);
}
