import { getCurrentMonthBudgetsWithDetails } from '@/lib/budget/budget.actions';
import BudgetList from '@/components/budget/BudgetList';
import PageHeader from '@/components/PageHeader';
import BudgetFormButton from '@/components/budget/budget-form/BudgetFormButton';
import ManageTagsButton from '@/components/budget/tags/ManageTagsButton';
import PageHeaderCreateContent, {
	headerActionSize,
	headerPrimaryClass,
} from '@/components/PageHeaderCreateContent';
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
			<BudgetListProvider initialItems={budgets}>
				<PageHeader
					eyebrow="Make room for what matters"
					title="Budgets"
					description="Keep track of your spending, one budget at a time."
					actions={
						<>
							<ManageTagsButton />
							<BudgetFormButton className={headerPrimaryClass} size={headerActionSize}>
								<PageHeaderCreateContent kind="budget" />
							</BudgetFormButton>
						</>
					}
				/>
				<Suspense fallback={<BudgetListSkeleton />}>
					<BudgetList />
				</Suspense>
			</BudgetListProvider>
		</main>
	);
}
