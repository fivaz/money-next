import { Suspense } from 'react';
import TransactionListSkeleton from '@/components/transaction/TransactionListSkeleton';
import PageHeader from '@/components/PageHeader';
import SearchTransactions from '@/components/transaction/SearchTransactions';
import TransactionSearchWithData from '@/components/transaction/TransactionSearchWithData';
import TransactionPageActions from '@/components/transaction/TransactionPageActions';
import AccountList from '@/components/accounts/AccountList';
import AccountListSkeleton from '@/components/accounts/AccountListSkeleton';
import { AccountListProvider } from '@/lib/account/AccountListProvider';
import { getAccounts } from '@/lib/account/account.actions';

type HomePageProps = { searchParams: Promise<{ query?: string; page?: string }> };

export default async function HomePage({ searchParams }: HomePageProps) {
	const { query, page } = await searchParams;
	const accounts = await getAccounts();
	const currentPage = Number(page) || 1;
	return (
		<main className="flex flex-col gap-5">
			<AccountListProvider initialAccounts={accounts}>
				<PageHeader
					eyebrow="Your money in motion"
					title="Transactions"
					description="Manage your accounts and follow every transaction."
					search={
						<Suspense fallback={<div className="h-11 w-full rounded-lg bg-slate-100 md:h-9" />}>
							<SearchTransactions />
						</Suspense>
					}
					actions={<TransactionPageActions />}
				/>
				{query ? (
					<Suspense fallback={<TransactionListSkeleton />}>
						<TransactionSearchWithData query={query} page={currentPage} />
					</Suspense>
				) : (
					<Suspense fallback={<AccountListSkeleton />}>
						<AccountList />
					</Suspense>
				)}
			</AccountListProvider>
		</main>
	);
}
