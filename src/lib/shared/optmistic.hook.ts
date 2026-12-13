'use client';

import { useCallback, useEffect, useState } from 'react';

type Action<I> =
	| { type: 'add'; item: I }
	| { type: 'delete'; id: number }
	| { type: 'edit'; item: I }
	| { type: 'replaceItem'; id: number; item: I }
	| { type: 'replace'; newList: I[] };

export function useOptimisticList<I extends { id: number }>({
	initialItems,
	sortFn,
	mutate,
}: {
	initialItems: I[];
	sortFn?: (a: I, b: I) => number;
	mutate?: () => void;
}) {
	const [items, setItems] = useState(initialItems);

	useEffect(() => {
		setItems(initialItems);
	}, [initialItems]);

	const apply = useCallback(
		(action: Action<I>) => {
			setItems((current) => {
				let updated: I[];
				switch (action.type) {
					case 'add':
						updated = [...current, action.item];
						break;
					case 'delete':
						updated = current.filter((item) => item.id !== action.id);
						break;
					case 'edit':
						updated = current.map((item) => (item.id === action.item.id ? action.item : item));
						break;
					case 'replaceItem':
						updated = current.map((item) => (item.id === action.id ? action.item : item));
						break;
					case 'replace':
						updated = action.newList;
						break;
				}
				return sortFn ? updated.toSorted(sortFn) : updated;
			});
		},
		[sortFn],
	);

	const addItem = useCallback((item: I) => apply({ type: 'add', item }), [apply]);
	const deleteItem = useCallback((id: number) => apply({ type: 'delete', id }), [apply]);
	const editItem = useCallback((item: I) => apply({ type: 'edit', item }), [apply]);
	const replaceItem = useCallback(
		(id: number, item: I) => apply({ type: 'replaceItem', id, item }),
		[apply],
	);
	const updateList = useCallback((newList: I[]) => apply({ type: 'replace', newList }), [apply]);
	const updateItems = useCallback(
		(update: (current: I[]) => I[]) => {
			setItems((current) => {
				const updated = update(current);
				return sortFn ? updated.toSorted(sortFn) : updated;
			});
		},
		[sortFn],
	);
	return { items, addItem, deleteItem, editItem, replaceItem, updateList, updateItems, mutate };
}
