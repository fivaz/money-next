import React, { useRef, InputHTMLAttributes, ChangeEvent } from 'react';
import { SearchIcon, XIcon } from 'lucide-react';
import { Input } from '@/components/base/input';
import clsx from 'clsx';

type SearchInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> & {
	value: string;
	onChange: (e: ChangeEvent<HTMLInputElement>) => void;
	onClear?: () => void;
	className?: string;
};

export default function SearchInput({
	value,
	className,
	onChange,
	onClear,
	...props
}: SearchInputProps) {
	const inputRef = useRef<HTMLInputElement>(null);
	const hasText = value.length > 0;

	const clearInput = () => {
		onClear?.();
		inputRef.current?.focus();
	};

	return (
		<div className="relative flex w-full items-center">
			<SearchIcon
				aria-hidden="true"
				className="pointer-events-none absolute left-3 z-10 size-4 text-slate-400"
			/>
			<Input
				ref={inputRef}
				value={value}
				onChange={onChange}
				{...props}
				className={clsx('[&_input]:pr-9 [&_input]:pl-9', className)}
			/>
			{hasText && (
				<button
					type="button"
					aria-label="Clear search"
					className="absolute right-2 text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300"
					onClick={clearInput}
				>
					<XIcon className="size-5" aria-hidden="true" />
				</button>
			)}
		</div>
	);
}
