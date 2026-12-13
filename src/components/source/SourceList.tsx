'use client';
import SourceItem from '@/components/source/SourceItem';
import { DragDropProvider } from '@dnd-kit/react';
import { move } from '@dnd-kit/helpers';
import { reorderSources } from '@/lib/source/source.actions';
import { useSourceList } from '@/lib/source/SourceListProvider';

type SourceProps = {};
export default function SourceList({}: SourceProps) {
	const { items: sources, updateList } = useSourceList();

	const handleDragEnd = (event: Parameters<typeof move>[1]) => {
		if (('canceled' in event && event.canceled) || sources.some((item) => item.id < 0)) return;
		const newSources = move(sources, event);
		updateList(newSources);
		void reorderSources(newSources);
	};

	return (
		<div className="flex flex-col gap-4">
			{sources.length === 0 && (
				<p className="rounded-lg border border-dashed border-gray-300 p-5 text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
					No sources have a value on this date yet.
				</p>
			)}
			<ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
				<DragDropProvider onDragEnd={handleDragEnd}>
					{sources.map((source, index) => (
						<SourceItem index={index} key={source.id} source={source} />
					))}
				</DragDropProvider>
			</ul>
		</div>
	);
}
