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
			className="rounded-lg border border-gray-300 bg-gray-50 dark:border-gray-600 dark:bg-gray-800"
		>
			<div className="rounded-x-lg flex flex-col gap-2 rounded-t-lg border-gray-300 p-3 dark:border-gray-600">
				<div className="flex items-center justify-between">
					<div className="flex items-center gap-2">
						<DragHandle handleRef={handleRef} label={`Reorder source ${source.name}`} />
						<Text>
							<IconView className="size-5" name={source.icon} />
						</Text>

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
