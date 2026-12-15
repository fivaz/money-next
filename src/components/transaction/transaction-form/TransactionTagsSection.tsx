'use client';

import { useEffect, type Dispatch, type SetStateAction } from 'react';
import { XIcon } from 'lucide-react';
import { Listbox, ListboxOption } from '@/components/base/listbox';
import { useBudgetTags } from '@/lib/budget-tags/budget-tags.client';
import type { TransactionIn } from './transaction-form.utils';

export default function TransactionTagsSection({
	transactionIn,
	setTransactionIn,
}: {
	transactionIn: TransactionIn;
	setTransactionIn: Dispatch<SetStateAction<TransactionIn>>;
}) {
	const { data: tags, error, mutate } = useBudgetTags();
	const selected = transactionIn.tagIds ?? [];
	useEffect(() => {
		if (!tags || error) return;
		const valid = new Set(tags.map((tag) => tag.id));
		setTransactionIn((current) => {
			if (!current.tagIds) return current;
			const remaining = current.tagIds.filter((id) => valid.has(id));
			return remaining.length === current.tagIds.length
				? current
				: { ...current, tagIds: remaining };
		});
	}, [tags, error, setTransactionIn]);
	return (
		<section
			aria-label="Transaction tags"
			className="space-y-2 rounded-xl border border-slate-200 p-3 dark:border-slate-700"
		>
			<p className="text-sm font-medium text-zinc-950 dark:text-white">
				Tags <span className="font-normal text-slate-500">(optional)</span>
			</p>
			<p className="text-xs text-slate-500 dark:text-slate-400">
				Tags apply to this transaction{transactionIn.splitEnabled ? ' and all its parts' : ''}.
				Manage tags on the Budgets page.
			</p>
			{!error && (
				<div className="flex flex-wrap gap-2">
					{tags
						?.filter((tag) => selected.includes(tag.id))
						.map((tag) => (
							<button
								key={tag.id}
								type="button"
								onClick={() =>
									setTransactionIn((current) => ({
										...current,
										tagIds: selected.filter((id) => id !== tag.id),
									}))
								}
								aria-label={`Remove ${tag.name} tag`}
								className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2 py-1 text-xs font-semibold dark:border-slate-600"
							>
								<span className="size-2 rounded-full" style={{ backgroundColor: tag.color }} />
								{tag.name}
								<XIcon className="size-3" />
							</button>
						))}
				</div>
			)}
			{error ? (
				<p role="alert" className="text-sm text-red-600">
					Could not load tags.{' '}
					<button type="button" className="underline" onClick={() => void mutate()}>
						Retry
					</button>
				</p>
			) : !tags ? (
				<p className="text-sm text-slate-500">Loading tags…</p>
			) : tags.length === 0 ? (
				<p className="text-sm text-slate-500">
					No tags yet. Create one with Manage tags on the Budgets page.
				</p>
			) : (
				<Listbox
					aria-label="Add a transaction tag"
					value={null}
					placeholder="Add a tag"
					disabled={tags.every((tag) => selected.includes(tag.id))}
					onChange={(id: number | null) => {
						if (id !== null)
							setTransactionIn((current) => ({
								...current,
								tagIds: [...(current.tagIds ?? []), id],
							}));
					}}
				>
					{tags
						.filter((tag) => !selected.includes(tag.id))
						.map((tag) => (
							<ListboxOption key={tag.id} value={tag.id} className="gap-2">
								<span
									className="inline-block size-2 shrink-0 rounded-full"
									style={{ backgroundColor: tag.color }}
								/>{' '}
								{tag.name}
							</ListboxOption>
						))}
				</Listbox>
			)}
		</section>
	);
}
