import PageHeaderSkeleton from '@/components/PageHeaderSkeleton';
import AccountListSkeleton from '@/components/accounts/AccountListSkeleton';

export default function HomePageSkeleton() {
	return (
		<main className="flex flex-col gap-5">
			<PageHeaderSkeleton
				eyebrow="Your money in motion"
				title="Transactions"
				description="Manage your accounts and follow every transaction."
				search
				actions
			/>
			<AccountListSkeleton />
		</main>
	);
}
