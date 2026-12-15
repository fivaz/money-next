'use client';
import TransactionItem from '@/components/transaction/TransactionItem/TransactionItem';
import { useTransactionList } from '@/lib/transaction/useTransactionList';
import { useBudgetTags } from '@/lib/budget-tags/budget-tags.client';
import { useAsOf } from '@/lib/shared/date.utils.client';
import { partInMonth } from '@/lib/transaction/split.utils';

export default function BudgetTransactions({ budgetId }: { budgetId: number }) {
	const { transactions } = useTransactionList();
	const { data: tags = [] } = useBudgetTags();
	const asOf = useAsOf();
	return (
		<ul role="list" className="divide-y divide-slate-100 px-4 sm:px-5 dark:divide-slate-700">
			{transactions.flatMap((transaction) => {
				if ((transaction.allocations?.length ?? 0) < 2) {
					if (transaction.budget?.id !== budgetId || !partInMonth({}, transaction, asOf)) return [];
					return [
						<TransactionItem
							key={transaction.id}
							transaction={transaction}
							budgetId={budgetId}
							tags={tags}
						/>,
					];
				}
				return transaction
					.allocations!.map((part, index) => ({ part, index }))
					.filter(
						({ part }) => part.budget?.id === budgetId && partInMonth(part, transaction, asOf),
					)
					.map(({ part, index }) => (
						<TransactionItem
							key={`${transaction.id}-${part.id ?? index}`}
							transaction={transaction}
							tags={tags}
							budgetId={budgetId}
							part={part}
						/>
					));
			})}
		</ul>
	);
}
