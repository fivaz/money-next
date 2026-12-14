'use client';

import AccountItem from '@/components/accounts/AccountItem';
import { useAccountList } from '@/lib/account/useAccountList';
import { useAsOf } from '@/lib/shared/date.utils.client';
import { move } from '@dnd-kit/helpers';
import { reorderAccounts } from '@/lib/account/account.actions';
import { DragDropProvider } from '@dnd-kit/react';

export default function AccountList() {
	const { accounts, setAccounts } = useAccountList();

	const asOf = useAsOf();

	const handleDragEnd = (event: Parameters<typeof move>[1]) => {
		if (('canceled' in event && event.canceled) || accounts.some((item) => item.id < 0)) return;
		const newAccounts = move(accounts, event);
		setAccounts(newAccounts);
		void reorderAccounts(newAccounts);
	};

	return (
		<div className="flex flex-col gap-4">
			<ul className="space-y-4">
				<DragDropProvider onDragEnd={handleDragEnd}>
					{accounts.map((account, index) => (
						<AccountItem index={index} key={account.id} account={account} asOf={asOf} />
					))}
				</DragDropProvider>
			</ul>
		</div>
	);
}
