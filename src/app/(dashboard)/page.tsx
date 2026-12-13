import { Suspense } from 'react';
import { TransactionListSkeleton } from '@/app/(dashboard)/loading';
import PageHeader from '@/components/PageHeader';
import SearchTransactions from '@/components/transaction/SearchTransactions';
import TransactionSearchWithData from '@/components/transaction/TransactionSearchWithData';
import { Skeleton } from '@/components/Skeleton';
import AccountListWithData from '@/components/accounts/AccountListWithData';
import AccountListSkeleton from '@/components/accounts/AccountListSkeleton';

type HomePageProps = {
	searchParams: Promise<{ query?: string; page?: string }>;
};

export default async function HomePage({ searchParams }: HomePageProps) {
	const { query, page } = await searchParams;

	const currentPage = Number(page) || 1;

	return (
		<main className="flex flex-col gap-5">
			<PageHeader
				eyebrow="Your money in motion"
				title="Transactions"
				description="Manage your accounts and follow every transaction."
			/>
			<div className="flex justify-end">
				<Suspense fallback={<Skeleton />}>
					<SearchTransactions />
				</Suspense>
			</div>

			{query ? (
				<Suspense fallback={<TransactionListSkeleton />}>
					<TransactionSearchWithData query={query} page={currentPage} />
				</Suspense>
			) : (
				<Suspense fallback={<AccountListSkeleton />}>
					<AccountListWithData />
				</Suspense>
			)}
		</main>
	);
}
