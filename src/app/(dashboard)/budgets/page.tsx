import { getCurrentMonthBudgetsWithDetails } from '@/lib/budget/budget.actions';
import BudgetList from '@/components/budget/BudgetList';
import { Heading } from '@/components/base/heading';
import { BudgetListProvider } from '@/lib/budget/BudgetListProvider';
import BudgetListSkeleton from '@/components/budget/BudgetListSkeleton';
import { Suspense } from 'react';
import { getISODate } from '@/lib/shared/date.utils';

type BudgetsPageProps = {
	searchParams: Promise<{ asOf?: string }>;
};

export default async function BudgetsPage({ searchParams }: BudgetsPageProps) {
	const { asOf: asOfString } = await searchParams;

	const asOf = asOfString || getISODate(new Date());

	const budgets = await getCurrentMonthBudgetsWithDetails(asOf);

	return (
		<main className="flex flex-col gap-5">
			<div>
				<p className="mb-2 text-[11px] font-extrabold tracking-[.13em] text-amber-700 uppercase dark:text-amber-400">
					Make room for what matters
				</p>
				<Heading>Budgets</Heading>
				<p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
					Keep track of your spending, one budget at a time.
				</p>
			</div>
			<BudgetListProvider initialItems={budgets}>
				<Suspense fallback={<BudgetListSkeleton />}>
					<BudgetList />
				</Suspense>
			</BudgetListProvider>
		</main>
	);
}
