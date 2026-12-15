import { GripVertical } from 'lucide-react';
import clsx from 'clsx';

type DragHandleProps = {
	label: string;
	disabled?: boolean;
	handleRef: (element: Element | null) => void;
	showLabel?: boolean;
};

export default function DragHandle({
	label,
	handleRef,
	disabled = false,
	showLabel = false,
}: DragHandleProps) {
	return (
		<button
			ref={handleRef}
			type="button"
			aria-label={label}
			disabled={disabled}
			title={label}
			className={clsx(
				'cursor-grab touch-none rounded-md text-gray-400 hover:bg-gray-200 hover:text-gray-700 focus-visible:ring-2 focus-visible:ring-yellow-500 focus-visible:outline-none active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-40 dark:hover:bg-gray-700 dark:hover:text-gray-200',
				showLabel
					? 'flex min-h-10 shrink-0 items-center gap-1 rounded-lg border border-dashed border-slate-400 bg-white px-2 text-slate-600 dark:border-slate-500 dark:bg-slate-800 dark:text-slate-300'
					: 'p-1',
			)}
		>
			<GripVertical className="size-5" aria-hidden="true" />
			{showLabel && (
				<span aria-hidden="true" className="text-xs font-semibold">
					Drag
				</span>
			)}
		</button>
	);
}
