'use client';
import TransactionItem from '@/components/transaction/TransactionItem/TransactionItem';
import { useTransactionList } from '@/lib/transaction/useTransactionList';
import { useBudgetTags } from '@/lib/budget-tags/budget-tags.client';

type AccountTransactionsProps = {
	accountId: number;
};

export default function AccountTransactions({ accountId }: AccountTransactionsProps) {
	const { transactions } = useTransactionList();
	const { data: tags = [] } = useBudgetTags();

	return (
		<ul role="list" className="divide-y divide-slate-100 px-4 sm:px-5 dark:divide-slate-700">
			{transactions.map((transaction) => (
				<TransactionItem
					key={transaction.id}
					transaction={transaction}
					accountId={accountId}
					tags={tags}
				/>
			))}
		</ul>
	);
}
