import { GripVertical } from 'lucide-react';

export default function DragPreview({ name }: { name: string }) {
	return (
		<div
			aria-hidden="true"
			className="inline-flex max-w-full items-center gap-2 rounded-xl border border-amber-400 bg-white px-3 py-2 font-semibold text-slate-800 shadow-xl dark:bg-slate-800 dark:text-white"
		>
			<GripVertical className="size-5 text-amber-600" aria-hidden="true" />
			<span className="truncate">{name}</span>
		</div>
	);
}
