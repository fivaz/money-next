import { cookies } from 'next/headers';
import { Heading } from '@/components/base/heading';
import DateSwitcher from '@/components/date-switcher/DateSwitcher';
import OverviewCharts from '@/components/overview/OverviewCharts';
import { fetchAPI } from '@/lib/shared/api.utils.actions';
import { COOKIE } from '@/lib/const';
import { overviewMonths, summarizeMonths, type OverviewTransaction } from '@/lib/overview/overview';

type Props = { searchParams: Promise<{ asOf?: string }> };

export default async function OverviewPage({ searchParams }: Props) {
	const { asOf } = await searchParams;
	const timezone = (await cookies()).get(COOKIE.TIMEZONE)?.value || 'UTC';
	const today = new Intl.DateTimeFormat('en-CA', {
		timeZone: timezone,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
	}).format(new Date());
	let periods;
	try {
		periods = overviewMonths(asOf || today);
	} catch {
		periods = overviewMonths(today);
	}
	const [allocations, monthlyTransactions] = await Promise.all([
		fetchAPI(`budgets?asOf=${periods[periods.length - 1].cutoff}`, { cache: 'no-store' }),
		Promise.all(
			periods.map(async ({ month, cutoff }) => {
				const transactions: OverviewTransaction[] = await fetchAPI(`transactions?asOf=${cutoff}`, {
					cache: 'no-store',
				});
				return { month, transactions };
			}),
		),
	]);
	const summary = summarizeMonths(monthlyTransactions);
	return (
		<section className="space-y-6">
			<div className="flex flex-wrap items-center justify-between gap-4">
				<div>
					<Heading>Overview</Heading>
					<p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
						Understand how your money moves over time.
					</p>
				</div>
				<DateSwitcher />
			</div>
			<OverviewCharts {...summary} allocations={allocations} />
		</section>
	);
}
