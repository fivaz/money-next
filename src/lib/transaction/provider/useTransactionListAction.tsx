'use client';

import { useState, useEffect } from 'react';
import { Transaction } from '@/lib/transaction/transaction.model';
import {
	createTransactionAction,
	updateTransactionAction,
	deleteTransactionAction,
} from '@/lib/transaction/transaction.actions';
import { mutateTransactions } from '@/lib/transaction/transaction.utils-api';
import { useAsOf } from '@/lib/shared/date.utils.client';
import { temporaryId } from '@/lib/shared/temporary-id';
import { useMutationFeedback } from '@/components/MutationFeedback/MutationFeedback';
import { refreshBudgetTags } from '@/lib/budget-tags/budget-tags.client';

export function useTransactionListActions(
	initialTransactions: Transaction[],
	source?: { type: 'account' | 'budget'; id: number },
) {
	const [transactions, setTransactions] = useState<Transaction[]>(initialTransactions);
	const asOf = useAsOf();
	const reportFailure = useMutationFeedback();

	useEffect(() => {
		setTransactions(initialTransactions);
	}, [initialTransactions]);

	const isFromSource = (transaction: Omit<Transaction, 'id'>) => {
		if (!source) return false;
		if (source.type === 'account') {
			if (transaction.account?.id !== source.id && transaction.destination?.id !== source.id)
				return false;
			const month = asOf.slice(0, 7);
			if (transaction.spreadStart && transaction.spreadEnd) {
				return (
					transaction.spreadStart.slice(0, 7) <= month && transaction.spreadEnd.slice(0, 7) >= month
				);
			}
			const date = new Date(transaction.date);
			const localMonth = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
			return localMonth === month;
		}
		if (source.type === 'budget')
			return (
				transaction.budget?.id === source.id ||
				((transaction.allocations?.length ?? 0) > 1 &&
					!!transaction.allocations?.some((part) => part.budget?.id === source.id))
			);
		return false;
	};

	const createTransaction = async (toCreate: Omit<Transaction, 'id'>) => {
		const tempId = temporaryId();
		const optimisticTransaction: Transaction = { ...toCreate, id: tempId };

		// Only optimistically add if it belongs to the current source
		if (isFromSource(toCreate)) {
			setTransactions((prev) => [optimisticTransaction, ...prev]);
		}

		try {
			const created = await createTransactionAction(toCreate);

			// Only update optimistic entry if it was added
			if (isFromSource(toCreate)) {
				setTransactions((prev) =>
					prev.map((current) => (current.id === tempId ? created : current)),
				);
			}

			// Let global SWR mutate trigger the rest
			mutateTransactions(toCreate, asOf, source);
			void refreshBudgetTags();
		} catch (err) {
			console.error('Create failed', err);
			setTransactions((current) => current.filter((item) => item.id !== tempId));
			throw err;
		}
	};

	const updateTransaction = async (toUpdate: Transaction) => {
		const previous = transactions.find((item) => item.id === toUpdate.id);
		const previousIndex = transactions.findIndex((item) => item.id === toUpdate.id);
		const remainsVisible = !source || isFromSource(toUpdate);
		setTransactions((current) =>
			current.flatMap((item) =>
				item.id !== toUpdate.id ? [item] : remainsVisible ? [toUpdate] : [],
			),
		);
		try {
			await updateTransactionAction(toUpdate);
			mutateTransactions(toUpdate, asOf, source);
			void refreshBudgetTags();
		} catch (err) {
			if (previous)
				setTransactions((current) => {
					const existing = current.find((item) => item.id === previous.id);
					if (existing) return current.map((item) => (item === toUpdate ? previous : item));
					if (remainsVisible) return current;
					const restored = [...current];
					restored.splice(Math.min(previousIndex, restored.length), 0, previous);
					return restored;
				});
			throw err;
		}
	};

	const deleteTransaction = async (toDelete: Transaction) => {
		const previous = transactions.find((item) => item.id === toDelete.id);
		const index = transactions.findIndex((item) => item.id === toDelete.id);
		setTransactions((prev) => prev.filter((current) => current.id !== toDelete.id));

		try {
			await deleteTransactionAction(toDelete.id);
			mutateTransactions(toDelete, asOf, source);
			void refreshBudgetTags();
		} catch (err) {
			console.error('Delete failed', err);
			if (previous)
				setTransactions((current) => {
					if (current.some((item) => item.id === previous.id)) return current;
					const restored = [...current];
					restored.splice(Math.min(index, restored.length), 0, previous);
					return restored;
				});
			reportFailure('Could not delete the transaction. The change was reverted; please try again.');
		}
	};

	return {
		transactions,
		createTransaction,
		updateTransaction,
		deleteTransaction,
		setTransactions,
	};
}
