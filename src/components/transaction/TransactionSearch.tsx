'use client';

import TransactionItem from '@/components/transaction/TransactionItem/TransactionItem';
import { useTransactionList } from '@/lib/transaction/useTransactionList';
import { useBudgetTags } from '@/lib/budget-tags/budget-tags.client';

type TransactionProps = {};

export default function TransactionSearch({}: TransactionProps) {
	const { transactions } = useTransactionList();
	const { data: tags = [] } = useBudgetTags();

	return (
		<div className="flex flex-col rounded-lg border border-gray-300 bg-gray-100 dark:border-gray-600 dark:bg-gray-800">
			<ul role="list" className="divide-y divide-slate-100 px-4 sm:px-5 dark:divide-slate-700">
				{transactions.map((transaction) => (
					<TransactionItem
						accountId={transaction.account.id}
						key={transaction.id}
						transaction={transaction}
						tags={tags}
					/>
				))}
			</ul>
		</div>
	);
}
