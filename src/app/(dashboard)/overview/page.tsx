import { cookies } from 'next/headers';
import PageHeader from '@/components/PageHeader';
import OverviewCharts from '@/components/overview/OverviewCharts';
import FundingForecast from '@/components/overview/FundingForecast';
import OverviewDetails from '@/components/overview/OverviewDetails';
import { getCurrentMonthBudgetsWithDetails } from '@/lib/budget/budget.actions';
import type { Transaction } from '@/lib/transaction/transaction.model';
import { fetchAPI } from '@/lib/shared/api.utils.actions';
import { COOKIE } from '@/lib/const';
import { overviewMonths, type OverviewTransaction } from '@/lib/overview/overview';
import { getAccounts } from '@/lib/account/account.actions';
import { getBudgetTags } from '@/lib/budget-tags/budget-tags.actions';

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
	const [accounts, rawTransactions, budgets, tags]: [
		Awaited<ReturnType<typeof getAccounts>>,
		(OverviewTransaction & Transaction)[],
		Awaited<ReturnType<typeof getCurrentMonthBudgetsWithDetails>>,
		Awaited<ReturnType<typeof getBudgetTags>>,
	] = await Promise.all([
		getAccounts(),
		fetchAPI(
			`transactions/overview?from=${periods[0].month}-01&through=${periods[periods.length - 1].end}`,
			{ cache: 'no-store' },
		),
		getCurrentMonthBudgetsWithDetails(selectedDate),
		getBudgetTags(),
	]);
	const transactions = rawTransactions.map(
		({
			amount,
			tagIds,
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
			tagIds,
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
			<PageHeader
				eyebrow="Your money, at a glance"
				title="Overview"
				description="A clearer view of where your money goes."
			/>
			<OverviewCharts
				accounts={accounts}
				tags={tags}
				transactions={transactions}
				periods={periods}
				timezone={timezone}
			/>
			<FundingForecast accounts={accounts} asOf={selectedDate} timezone={timezone} />
			<OverviewDetails
				transactions={rawTransactions}
				budgets={budgets}
				asOf={selectedDate}
				timezone={timezone}
			/>
		</section>
	);
}
