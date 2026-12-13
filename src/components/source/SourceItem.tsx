'use client';
import { Strong, Text } from '@/components/base/text';
import { type Source } from '@/lib/source/source.model';
import { CogIcon } from 'lucide-react';
import SourceFormButton from '@/components/source/source-form/SourceFormButton';
import MoneyText from '@/components/MoneyText';
import IconView from '@/components/icon-picker/IconView';
import { useSortable } from '@dnd-kit/react/sortable';
import DragHandle from '@/components/DragHandle';

type SourceItemProps = {
	source: Source;
	index: number;
};

export default function SourceItem({ source, index }: SourceItemProps) {
	const { ref, handleRef } = useSortable({ id: source.id, index });

	return (
		<li
			ref={ref}
			className="rounded-2xl border border-slate-200 bg-white shadow-[0_4px_16px_#1f293708] dark:border-slate-700 dark:bg-[#1e2a38]"
		>
			<div className="flex flex-col gap-2 p-5">
				<div className="flex flex-wrap items-center justify-between gap-3">
					<div className="flex items-center gap-2">
						<DragHandle handleRef={handleRef} label={`Reorder source ${source.name}`} />
						<span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
							<IconView className="size-5" name={source.icon} />
						</span>

						<div className="min-w-0">
							<Strong className="block truncate">{source.name}</Strong>
							{source.effectiveDate && (
								<p className="text-xs text-gray-500 dark:text-gray-400">
									Since {source.effectiveDate}
								</p>
							)}
						</div>
					</div>
					<div className="flex shrink-0 items-center gap-2">
						<Text>
							<MoneyText addColor={false} addSign={false}>
								{source.balance}
							</MoneyText>
						</Text>
						<SourceFormButton source={source}>
							<CogIcon className="size-4 shrink-0" />
						</SourceFormButton>
					</div>
				</div>
			</div>
		</li>
	);
}
