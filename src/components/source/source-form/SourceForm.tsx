'use client';
import { FormEvent, useRef } from 'react';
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
import { useMutationFeedback } from '@/components/MutationFeedback/MutationFeedback';
import { temporaryId } from '@/lib/shared/temporary-id';
import { mutateExpectedBalances } from '@/lib/balance/balance.utils';
import { formatFRDate } from '@/lib/shared/date.utils';

type SourceFormProps = {
	source?: Source;
	isOpen: boolean;
	closeFormAction: () => void;
};

export default function SourceForm({ source, isOpen, closeFormAction }: SourceFormProps) {
	const formRef = useRef<HTMLFormElement>(null);
	const { items, addItem, editItem, replaceItem, deleteItem, updateItems } = useSourceList();
	const reportFailure = useMutationFeedback();
	const asOf = useAsOf();

	const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		const newSource = buildSource(new FormData(e.currentTarget));
		const previous = items.find((item) => item.id === source?.id);
		const tempId = temporaryId();
		const optimistic = { ...newSource, effectiveDate: asOf };
		if (source?.id) editItem(optimistic);
		else addItem({ ...optimistic, id: tempId });
		const request = source?.id ? editSourceDB(newSource, asOf) : addSourceDB(newSource, asOf);
		formRef.current?.reset();
		closeFormAction();
		void request
			.then((saved: Source) => {
				if (source?.id)
					updateItems((current) => current.map((item) => (item === optimistic ? saved : item)));
				else replaceItem(tempId, saved);
				void mutateExpectedBalances();
			})
			.catch(() => {
				if (source?.id && previous)
					updateItems((current) => current.map((item) => (item === optimistic ? previous : item)));
				else if (!source?.id) deleteItem(tempId);
				reportFailure('Could not save the source. The change was reverted; please try again.');
			});
	};

	async function handleDelete() {
		if (!source?.id) return;
		const previous = items.find((item) => item.id === source.id);
		const previousIndex = items.findIndex((item) => item.id === source.id);
		deleteItem(source.id);
		try {
			await deleteSourceDB(source.id);
			void mutateExpectedBalances();
		} catch {
			if (previous)
				updateItems((current) => {
					if (current.some((item) => item.id === previous.id)) return current;
					const restored = [...current];
					restored.splice(Math.min(previousIndex, restored.length), 0, previous);
					return restored;
				});
			reportFailure('Could not delete the source. The change was reverted; please try again.');
		}
	}

	return (
		<Dialog open={isOpen} onClose={closeFormAction}>
			<DialogTitle className="flex items-center justify-between">
				<span>{source?.id ? 'Edit Source' : 'Add Source'}</span>
				<Button onClick={closeFormAction} size="p-1">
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

				<DialogActions>
					<div>
						{source?.id && (
							<ConfirmButton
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
						type="submit"
					>
						Save
					</Button>
				</DialogActions>
			</form>
		</Dialog>
	);
}
