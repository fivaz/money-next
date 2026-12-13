'use client';
import { type Source } from '@/lib/source/source.model';
import { PencilIcon } from 'lucide-react';
import SourceFormButton from '@/components/source/source-form/SourceFormButton';
import IconView from '@/components/icon-picker/IconView';
import { useSortable } from '@dnd-kit/react/sortable';
import DragHandle from '@/components/DragHandle';
import { format, parseISO } from 'date-fns';

type SourceItemProps = { source: Source; index: number };

export default function SourceItem({ source, index }: SourceItemProps) {
	const { ref, handleRef } = useSortable({ id: source.id, index });
	const amount = new Intl.NumberFormat('de-CH', { style: 'currency', currency: 'CHF' }).format(
		source.balance / 100,
	);
	return (
		<li
			ref={ref}
			className="rounded-2xl border border-slate-200 bg-white p-[18px] shadow-[0_4px_16px_#1f293708] dark:border-slate-700 dark:bg-[#1e2a38]"
		>
			<div className="flex items-center gap-2.5">
				<DragHandle
					handleRef={handleRef}
					label={`Reorder source ${source.name}`}
					disabled={source.id < 0}
				/>
				<span className="grid size-[34px] shrink-0 place-items-center rounded-[10px] bg-[#fff3d5] text-[#b67c0e] dark:bg-amber-900/40 dark:text-amber-300">
					<IconView className="size-[18px]" name={source.icon} />
				</span>
				<div className="min-w-0 flex-1">
					<p className="truncate text-sm font-bold text-[#202c3a] dark:text-[#eef2f7]">
						{source.name}
					</p>
					<p className="mt-0.5 text-xs text-[#758292] dark:text-slate-400">
						{source.id < 0 ? 'Saving…' : 'Income source'}
					</p>
				</div>
				<SourceFormButton source={source}>
					<PencilIcon className="size-4 shrink-0" />
					<span className="sr-only">Edit {source.name}</span>
				</SourceFormButton>
			</div>
			<p className="mt-[17px] text-[22px] font-bold tracking-tight text-[#202c3a] tabular-nums dark:text-[#eef2f7]">
				{amount}
			</p>
			<p className="mt-0.5 text-xs text-[#758292] dark:text-slate-400">Expected amount</p>
			{source.effectiveDate && (
				<p className="mt-3.5 border-t border-slate-100 pt-3 text-xs text-[#758292] dark:border-slate-700 dark:text-slate-400">
					Latest value since {format(parseISO(source.effectiveDate), 'd MMM yyyy')}
				</p>
			)}
		</li>
	);
}
