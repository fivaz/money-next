'use client';

import AccountItem from '@/components/accounts/AccountItem';
import { useAccountList } from '@/lib/account/useAccountList';
import { useAsOf } from '@/lib/shared/date.utils.client';
import { move } from '@dnd-kit/helpers';
import { reorderAccounts } from '@/lib/account/account.actions';
import { DragDropProvider, DragOverlay } from '@dnd-kit/react';
import DragPreview from '@/components/DragPreview';
import { useState } from 'react';

export default function AccountList() {
	const { accounts, setAccounts } = useAccountList();
	const [collapsedIds, setCollapsedIds] = useState<Set<number>>(() => new Set());
	const [dragging, setDragging] = useState(false);

	const asOf = useAsOf();
	const toggleAccount = (id: number) => {
		setCollapsedIds((current) => {
			const next = new Set(current);
			if (next.has(id)) next.delete(id);
			else next.add(id);
			return next;
		});
	};

	const handleDragEnd = (event: Parameters<typeof move>[1]) => {
		setDragging(false);
		if (('canceled' in event && event.canceled) || accounts.some((item) => item.id < 0)) return;
		const newAccounts = move(accounts, event);
		setAccounts(newAccounts);
		void reorderAccounts(newAccounts);
	};

	return (
		<div className="flex flex-col gap-4">
			<DragDropProvider
				onBeforeDragStart={() => setCollapsedIds(new Set(accounts.map((account) => account.id)))}
				onDragStart={() => setDragging(true)}
				onDragEnd={handleDragEnd}
			>
				<ul className="space-y-4">
					{accounts.map((account, index) => (
						<AccountItem
							index={index}
							key={account.id}
							account={account}
							asOf={asOf}
							open={!collapsedIds.has(account.id)}
							onToggle={() => toggleAccount(account.id)}
							dragging={dragging}
						/>
					))}
				</ul>
				<DragOverlay>
					{(source) => <DragPreview name={String(source.data.name ?? 'Account')} />}
				</DragOverlay>
			</DragDropProvider>
		</div>
	);
}
