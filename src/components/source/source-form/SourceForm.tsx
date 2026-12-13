'use client';
import { FormEvent, useRef, useState } from 'react';
import { type Source } from '@/lib/source/source.model';
import { Field, Label } from '@/components/base/fieldset';
import { Input } from '@/components/base/input';
import { Dialog, DialogActions, DialogTitle } from '@/components/base/dialog';
import Button from '@/components/Button';
import { addSourceDB, deleteSourceDB, editSourceDB } from '@/lib/source/source.actions';
import { XIcon } from 'lucide-react';
import { buildSource } from '@/lib/source/source.utils';
import MoneyInput from '@/components/MoneyInput';
import IconPicker from '@/components/icon-picker/IconPicker';
import { useSourceList } from '@/lib/source/SourceListProvider';
import ConfirmButton from '@/components/Button/ConfirmButton';
import { useAsOf } from '@/lib/shared/date.utils.client';
import { mutateExpectedBalances } from '@/lib/balance/balance.utils';
import { formatFRDate } from '@/lib/shared/date.utils';

type SourceFormProps = {
	source?: Source;
	isOpen: boolean;
	closeFormAction: () => void;
};

export default function SourceForm({ source, isOpen, closeFormAction }: SourceFormProps) {
	const formRef = useRef<HTMLFormElement>(null);
	const { items, addItem, editItem, replaceItem, deleteItem, updateList } = useSourceList();
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState('');
	const asOf = useAsOf();

	const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		if (saving) return;
		const newSource = buildSource(new FormData(e.currentTarget));
		const previous = items;
		const tempId = -Date.now();
		setSaving(true);
		setError('');
		try {
			if (source?.id) {
				editItem(newSource);
				const saved: Source = await editSourceDB(newSource, asOf);
				editItem(saved);
			} else {
				addItem({ ...newSource, id: tempId });
				const saved: Source = await addSourceDB(newSource, asOf);
				replaceItem(tempId, saved);
			}
			void mutateExpectedBalances();
			formRef.current?.reset();
			closeFormAction();
		} catch {
			updateList(previous);
			setError('Could not save this source. Please try again.');
		} finally {
			setSaving(false);
		}
	};

	async function handleDelete() {
		if (!source?.id) return;
		const previous = items;
		deleteItem(source.id);
		try {
			await deleteSourceDB(source.id);
			void mutateExpectedBalances();
		} catch {
			updateList(previous);
			setError('Could not delete this source. Please try again.');
		}
	}

	return (
		<Dialog
			open={isOpen}
			onClose={() => {
				if (!saving) closeFormAction();
			}}
		>
			<DialogTitle className="flex items-center justify-between">
				<span>{source?.id ? 'Edit Source' : 'Add Source'}</span>
				<Button onClick={closeFormAction} disabled={saving} size="p-1">
					<XIcon />
				</Button>
			</DialogTitle>

			<form className="z-20 mt-4 space-y-4" onSubmit={handleSubmit} ref={formRef}>
				<p className="text-sm text-gray-500 dark:text-gray-400">
					The value, name and icon will apply from <time dateTime={asOf}>{formatFRDate(asOf)}</time>{' '}
					until the next saved change.
				</p>
				<input type="hidden" name="id" defaultValue={source?.id} />
				<input type="hidden" name="sortOrder" defaultValue={source?.sortOrder} />
				<div className="grid grid-cols-3 gap-4">
					<Field className="col-span-2">
						<Label>Name</Label>
						<Input name="name" required defaultValue={source?.name} />
					</Field>
					<Field className="col-span-1">
						<Label>Balance</Label>
						<MoneyInput
							showCurrency
							required
							name="balance"
							defaultValue={source?.balance.toString()}
						/>
					</Field>
				</div>

				<IconPicker name="icon" defaultValue={source?.icon} />

				{error && (
					<p role="alert" className="text-sm text-red-600">
						{error}
					</p>
				)}
				<DialogActions>
					<div>
						{source?.id && (
							<ConfirmButton
								disabled={saving}
								message="This source and its history will be deleted for every date. This action cannot be undone."
								className="w-full justify-center sm:w-auto sm:justify-start"
								type="button"
								color="red"
								size="sm:px-2.5 sm:py-1.5 p-2.5"
								onClick={handleDelete}
							>
								Delete
							</ConfirmButton>
						)}
					</div>

					<Button
						size="sm:px-2.5 sm:py-1.5 p-2.5"
						className="w-full justify-center sm:w-auto sm:justify-start"
						loading={saving}
						type="submit"
					>
						Save
					</Button>
				</DialogActions>
			</form>
		</Dialog>
	);
}
