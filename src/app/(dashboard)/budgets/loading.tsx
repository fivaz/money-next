import PageHeaderSkeleton from '@/components/PageHeaderSkeleton';
import BudgetListSkeleton from '@/components/budget/BudgetListSkeleton';

export default function BudgetsPageSkeleton() {
	return (
		<main className="flex flex-col gap-5">
			<PageHeaderSkeleton
				eyebrow="Make room for what matters"
				title="Budgets"
				description="Keep track of your spending, one budget at a time."
				actions
			/>
			<BudgetListSkeleton />
		</main>
	);
}
