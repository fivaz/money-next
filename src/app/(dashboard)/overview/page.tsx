import { cookies } from 'next/headers';
import { Heading } from '@/components/base/heading';
import DateSwitcher from '@/components/date-switcher/DateSwitcher';
import OverviewCharts from '@/components/overview/OverviewCharts';
import OverviewDetails from '@/components/overview/OverviewDetails';
import { getCurrentMonthBudgetsWithDetails } from '@/lib/budget/budget.actions';
import type { Transaction } from '@/lib/transaction/transaction.model';
import { fetchAPI } from '@/lib/shared/api.utils.actions';
import { COOKIE } from '@/lib/const';
import { overviewMonths, type OverviewTransaction } from '@/lib/overview/overview';
import { getAccounts } from '@/lib/account/account.actions';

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
	const selectedDate = periods[periods.length - 1].cutoff;
	const [accounts, rawTransactions, budgets]: [
		Awaited<ReturnType<typeof getAccounts>>,
		(OverviewTransaction & Transaction)[],
		Awaited<ReturnType<typeof getCurrentMonthBudgetsWithDetails>>,
	] = await Promise.all([
		getAccounts(),
		fetchAPI(
			`transactions/overview?from=${periods[0].month}-01&through=${periods[periods.length - 1].end}`,
			{ cache: 'no-store' },
		),
		getCurrentMonthBudgetsWithDetails(selectedDate),
	]);
	const transactions = rawTransactions.map(
		({
			amount,
			isPaid,
			date,
			referenceDate,
			spreadStart,
			spreadEnd,
			account,
			destination,
			budget,
			allocations,
		}) => ({
			amount,
			isPaid,
			date,
			referenceDate,
			spreadStart,
			spreadEnd,
			account: { id: account.id },
			destination: destination ? { id: destination.id } : null,
			budget: budget ? { id: budget.id, name: budget.name } : null,
			allocations: allocations?.map((part) => ({
				amount: part.amount,
				budget: part.budget ? { id: part.budget.id, name: part.budget.name } : null,
				referenceDate: part.referenceDate,
			})),
		}),
	);
	return (
		<section className="space-y-6">
			<div className="flex flex-wrap items-center justify-between gap-4">
				<div>
					<p className="mb-2 text-[11px] font-extrabold tracking-[.13em] text-amber-700 uppercase dark:text-amber-400">
						Your money, at a glance
					</p>
					<Heading>Overview</Heading>
					<p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
						A clearer view of where your money goes.
					</p>
				</div>
				<DateSwitcher />
			</div>
			<OverviewCharts
				accounts={accounts}
				transactions={transactions}
				periods={periods}
				timezone={timezone}
			/>
			<OverviewDetails
				transactions={rawTransactions}
				budgets={budgets}
				asOf={selectedDate}
				timezone={timezone}
			/>
		</section>
	);
}
