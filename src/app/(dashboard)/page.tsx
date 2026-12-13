import { Suspense } from 'react';
import { TransactionListSkeleton } from '@/app/(dashboard)/loading';
import { Heading } from '@/components/base/heading';
import DateSwitcher from '@/components/date-switcher/DateSwitcher';
import DateSwitcherSkeleton from '@/components/date-switcher/DateSwitcherSkeleton';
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
			<div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
				<div>
					<p className="mb-2 text-[11px] font-extrabold tracking-[.13em] text-amber-700 uppercase dark:text-amber-400">
						Your money in motion
					</p>
					<Heading>Transactions</Heading>
					<p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
						Manage your accounts and follow every transaction.
					</p>
				</div>
				<div className="flex gap-3">
					<Suspense fallback={<DateSwitcherSkeleton />}>
						<DateSwitcher />
					</Suspense>
					<Suspense fallback={<Skeleton />}>
						<SearchTransactions />
					</Suspense>
				</div>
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
