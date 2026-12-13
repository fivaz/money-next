'use client';
import TransactionItem from '@/components/transaction/TransactionItem/TransactionItem';
import { useTransactionList } from '@/lib/transaction/useTransactionList';

type AccountTransactionsProps = {
	accountId: number;
};

export default function AccountTransactions({ accountId }: AccountTransactionsProps) {
	const { transactions } = useTransactionList();

	return (
		<ul role="list" className="divide-y divide-slate-100 px-4 sm:px-5 dark:divide-slate-700">
			{transactions.map((transaction) => (
				<TransactionItem key={transaction.id} transaction={transaction} accountId={accountId} />
			))}
		</ul>
	);
}
