'use client';

import { createContext, Dispatch, ReactNode, SetStateAction, useState } from 'react';
import {
	createAccountAction,
	updateAccountAction,
	deleteAccountAction,
} from '@/lib/account/account.actions';
import { Account } from './account.model';
import { mutateAccounts } from '@/lib/account/account.utils-api';
import { useMutationFeedback } from '@/components/MutationFeedback/MutationFeedback';
import { temporaryId } from '@/lib/shared/temporary-id';

type AccountListContextType = {
	accounts: Account[];
	setAccounts: Dispatch<SetStateAction<Account[]>>;
	createAccount: (data: Account) => Promise<void>;
	updateAccount: (data: Account) => Promise<void>;
	deleteAccount: (id: number) => Promise<void>;
};

export const AccountListContext = createContext<AccountListContextType | undefined>(undefined);

export function AccountListProvider({
	children,
	initialAccounts,
}: {
	children: ReactNode;
	initialAccounts: Account[];
}) {
	const [accounts, setAccounts] = useState<Account[]>(initialAccounts);
	const reportFailure = useMutationFeedback();

	const createAccount = async (data: Omit<Account, 'id'>) => {
		const tempId = temporaryId();
		const optimisticAccount: Account = { ...data, id: tempId };

		setAccounts((prev) => [...prev, optimisticAccount]);

		try {
			const created = await createAccountAction(data);
			setAccounts((prev) => prev.map((current) => (current.id === tempId ? created : current)));
			mutateAccounts();
		} catch (err) {
			console.error('Create failed', err);
			setAccounts((current) => current.filter((item) => item.id !== tempId));
			reportFailure('Could not create the account. The change was reverted; please try again.');
		}
	};

	const updateAccount = async (update: Account) => {
		const previousAccounts = accounts;

		setAccounts((prev) => prev.map((current) => (current.id === update.id ? update : current)));

		try {
			await updateAccountAction(update);
			mutateAccounts();
		} catch (err) {
			console.error('Update failed', err);
			const previous = previousAccounts.find((item) => item.id === update.id);
			if (previous)
				setAccounts((current) => current.map((item) => (item === update ? previous : item)));
			reportFailure('Could not save the account. The change was reverted; please try again.');
		}
	};

	const deleteAccount = async (id: number) => {
		const previous = accounts.find((item) => item.id === id);
		const index = accounts.findIndex((item) => item.id === id);
		setAccounts((prev) => prev.filter((current) => current.id !== id));

		try {
			await deleteAccountAction(id);
			mutateAccounts();
		} catch (err) {
			console.error('Delete failed', err);
			if (previous)
				setAccounts((current) => {
					if (current.some((item) => item.id === previous.id)) return current;
					const restored = [...current];
					restored.splice(Math.min(index, restored.length), 0, previous);
					return restored;
				});
			reportFailure('Could not delete the account. The change was reverted; please try again.');
		}
	};

	return (
		<AccountListContext.Provider
			value={{
				accounts,
				setAccounts,
				createAccount,
				updateAccount,
				deleteAccount,
			}}
		>
			{children}
		</AccountListContext.Provider>
	);
}
