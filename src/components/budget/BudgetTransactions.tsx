'use client';
import TransactionItem from '@/components/transaction/TransactionItem/TransactionItem';
import { useTransactionList } from '@/lib/transaction/useTransactionList';

export default function BudgetTransactions({ budgetId }: { budgetId: number }) {
	const { transactions } = useTransactionList();

	return (
		<ul role="list" className="divide-y divide-gray-300 dark:divide-gray-600">
			{transactions.map((transaction) => (
				<TransactionItem key={transaction.id} transaction={transaction} budgetId={budgetId} />
			))}
		</ul>
	);
}
