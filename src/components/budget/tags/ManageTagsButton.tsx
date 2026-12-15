'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { PencilIcon, TagsIcon, Trash2Icon, XIcon } from 'lucide-react';
import Button from '@/components/Button';
import { Dialog, DialogTitle } from '@/components/base/dialog';
import { Input } from '@/components/base/input';
import { usePrompt } from '@/components/Prompt/PromptContext';
import { useBudgetTags } from '@/lib/budget-tags/budget-tags.client';
import { deleteBudgetTag, saveBudgetTag } from '@/lib/budget-tags/budget-tags.actions';
import type { BudgetTag } from '@/lib/budget-tags/budget-tags.model';
import { headerActionSize } from '@/components/PageHeaderCreateContent';

const colors = ['#b57d24', '#578ca1', '#8975ae', '#c27463', '#5e9975', '#727f98'];

export default function ManageTagsButton() {
	const [open, setOpen] = useState(false);
	const [editing, setEditing] = useState<BudgetTag | null>(null);
	const [name, setName] = useState('');
	const [color, setColor] = useState(colors[0]);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState('');
	const { data: tags, error: loadError, mutate } = useBudgetTags();
	const { createPrompt } = usePrompt();
	const router = useRouter();
	const reset = () => {
		setEditing(null);
		setName('');
		setColor(colors[0]);
		setError('');
	};
	const close = () => {
		if (!busy) {
			setOpen(false);
			reset();
		}
	};
	const submit = async (event: React.FormEvent) => {
		event.preventDefault();
		const trimmed = name.trim();
		if (!trimmed) {
			setError('Enter a tag name.');
			return;
		}
		if (
			tags?.some(
				(tag) => tag.id !== editing?.id && tag.name.toLowerCase() === trimmed.toLowerCase(),
			)
		) {
			setError('A tag with this name already exists.');
			return;
		}
		setBusy(true);
		setError('');
		try {
			await saveBudgetTag({ id: editing?.id, name: trimmed, color });
			await mutate();
			router.refresh();
			reset();
		} catch {
			setError('Could not save this tag. Please try again.');
		} finally {
			setBusy(false);
		}
	};
	const remove = async (tag: BudgetTag) => {
		const confirmed = await createPrompt({
			title: `Delete ${tag.name}?`,
			message: `This removes the tag from ${tag.budgetIds.length} ${tag.budgetIds.length === 1 ? 'budget' : 'budgets'} and ${tag.transactionCount} ${tag.transactionCount === 1 ? 'transaction' : 'transactions'}. Budgets and transactions will remain.`,
		});
		if (!confirmed) return;
		setBusy(true);
		setError('');
		try {
			await deleteBudgetTag(tag.id);
			await mutate();
			router.refresh();
			if (editing?.id === tag.id) reset();
		} catch {
			setError('Could not delete this tag. Please try again.');
		} finally {
			setBusy(false);
		}
	};
	return (
		<>
			<Button
				type="button"
				size={headerActionSize}
				onClick={() => setOpen(true)}
				aria-label="Manage tags"
			>
				<TagsIcon className="size-4" aria-hidden="true" />
				<span className="sr-only whitespace-nowrap md:not-sr-only">Manage tags</span>
			</Button>
			<Dialog open={open} onClose={close} size="md" className="sm:!p-6">
				<DialogTitle className="flex items-center justify-between">
					<span>Manage tags</span>
					<Button type="button" size="p-1" aria-label="Close tag management" onClick={close}>
						<XIcon />
					</Button>
				</DialogTitle>
				<p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
					Create tags to group budgets and transactions in Overview. Changes apply wherever the tag
					is used.
				</p>
				<div className="mt-4 max-h-56 overflow-y-auto">
					{loadError ? (
						<p role="alert" className="text-sm text-red-600">
							Could not load tags.{' '}
							<button className="underline" onClick={() => void mutate()}>
								Retry
							</button>
						</p>
					) : !tags ? (
						<p className="text-sm text-slate-500">Loading tags…</p>
					) : tags.length === 0 ? (
						<p className="text-sm text-slate-500">No tags yet. Create your first tag below.</p>
					) : (
						tags.map((tag) => (
							<div
								key={tag.id}
								className="flex items-center gap-2 border-b border-slate-100 py-2 dark:border-slate-700"
							>
								<span
									className="size-3 shrink-0 rounded-full"
									style={{ backgroundColor: tag.color }}
								/>
								<span className="min-w-0 flex-1 truncate text-sm font-semibold">{tag.name}</span>
								<span className="text-xs text-slate-500">
									{tag.budgetIds.length} {tag.budgetIds.length === 1 ? 'budget' : 'budgets'} ·{' '}
									{tag.transactionCount}{' '}
									{tag.transactionCount === 1 ? 'transaction' : 'transactions'}
								</span>
								<Button
									type="button"
									size="p-2"
									disabled={busy}
									aria-label={`Edit ${tag.name} tag`}
									onClick={() => {
										setEditing(tag);
										setName(tag.name);
										setColor(tag.color);
										setError('');
									}}
								>
									<PencilIcon className="size-4" />
								</Button>
								<Button
									type="button"
									size="p-2"
									disabled={busy}
									aria-label={`Delete ${tag.name} tag`}
									onClick={() => void remove(tag)}
								>
									<Trash2Icon className="size-4 text-red-500" />
								</Button>
							</div>
						))
					)}
				</div>
				<form
					onSubmit={submit}
					className="mt-5 space-y-3 border-t border-slate-200 pt-4 dark:border-slate-700"
				>
					<label htmlFor="tag-name" className="text-sm font-semibold">
						{editing ? 'Edit tag' : 'New tag'}
					</label>
					<div className="flex items-start gap-2">
						<Input
							className="min-w-0 flex-1"
							id="tag-name"
							value={name}
							maxLength={80}
							onChange={(e) => setName(e.target.value)}
							placeholder="e.g. Essentials"
							disabled={busy}
						/>
						<Button
							type="submit"
							color="primary"
							className="h-11 shrink-0 sm:h-9"
							disabled={busy || !!loadError || !tags}
						>
							{editing ? 'Update' : 'Add tag'}
						</Button>
					</div>
					<fieldset>
						<legend className="sr-only">Tag color</legend>
						<div className="flex gap-3 py-1">
							{colors.map((value, index) => (
								<button
									key={value}
									type="button"
									aria-label={`Tag color ${index + 1}`}
									aria-pressed={color === value}
									onClick={() => setColor(value)}
									className={`size-6 rounded-full border-2 border-white ${color === value ? 'ring-2 ring-slate-700 dark:ring-white' : 'ring-1 ring-slate-300'}`}
									style={{ backgroundColor: value }}
								/>
							))}
						</div>
					</fieldset>
					{error && (
						<p role="alert" className="text-sm text-red-600">
							{error}
						</p>
					)}
					{editing && (
						<button
							type="button"
							className="text-sm font-semibold text-amber-700 underline dark:text-amber-400"
							onClick={reset}
						>
							Cancel editing
						</button>
					)}
				</form>
			</Dialog>
		</>
	);
}
