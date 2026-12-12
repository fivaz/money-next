import { GripVertical } from 'lucide-react';

type DragHandleProps = {
	label: string;
	handleRef: (element: Element | null) => void;
};

export default function DragHandle({ label, handleRef }: DragHandleProps) {
	return (
		<button
			ref={handleRef}
			type="button"
			aria-label={label}
			title={label}
			className="touch-none rounded-md p-1 text-gray-400 hover:bg-gray-200 hover:text-gray-700 focus-visible:ring-2 focus-visible:ring-yellow-500 focus-visible:outline-none active:cursor-grabbing dark:hover:bg-gray-700 dark:hover:text-gray-200"
		>
			<GripVertical className="size-5" aria-hidden="true" />
		</button>
	);
}
