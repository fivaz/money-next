'use client';

import React, { InputHTMLAttributes, useEffect, useMemo, useRef, useState } from 'react';
import { dynamicIconImports } from 'lucide-react/dynamic';
import IconView from './IconView';
import { filterIconNames } from './icon-search';
import SearchInput from '@/components/SearchInput';
import { Field, Label } from '../base/fieldset';

const pageSize = 48;
const iconNames = Object.keys(dynamicIconImports);

type IconPickerProps = Omit<
	InputHTMLAttributes<HTMLInputElement>,
	'value' | 'onChange' | 'defaultValue'
> & {
	value?: string | null;
	defaultValue?: string | null;
	onChange?: (value: string | null) => void;
};

export default function IconPicker({
	value,
	defaultValue = null,
	onChange,
	name,
	...props
}: IconPickerProps) {
	const isControlled = value !== undefined;
	const [internalValue, setInternalValue] = useState<string | null>(defaultValue);
	const [searchQuery, setSearchQuery] = useState('');
	const [visibleCount, setVisibleCount] = useState(pageSize);
	const gridRef = useRef<HTMLDivElement>(null);
	const sentinelRef = useRef<HTMLDivElement>(null);
	const selectedValue = isControlled ? value : internalValue;
	const filteredIcons = useMemo(() => filterIconNames(iconNames, searchQuery), [searchQuery]);
	const hasMore = visibleCount < filteredIcons.length;

	useEffect(() => {
		const grid = gridRef.current;
		const sentinel = sentinelRef.current;
		if (!grid || !sentinel || !hasMore || typeof IntersectionObserver === 'undefined') return;
		const observer = new IntersectionObserver(
			(entries) => {
				if (entries.some((entry) => entry.isIntersecting))
					setVisibleCount((count) => Math.min(count + pageSize, filteredIcons.length));
			},
			{ root: grid, rootMargin: '64px' },
		);
		observer.observe(sentinel);
		return () => observer.disconnect();
	}, [filteredIcons.length, hasMore, visibleCount]);

	const updateSearch = (query: string) => {
		setSearchQuery(query);
		setVisibleCount(pageSize);
		if (gridRef.current) gridRef.current.scrollTop = 0;
	};
	const selectIcon = (iconName: string) => {
		if (!isControlled) setInternalValue(iconName);
		onChange?.(iconName);
		updateSearch('');
	};

	return (
		<>
			<div className="flex flex-col gap-3">
				<Field>
					<Label>Icon</Label>
					{selectedValue && (
						<div className="mt-2 flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
							<IconView name={selectedValue} className="size-4 shrink-0" aria-hidden="true" />
							<span>Selected: {selectedValue}</span>
						</div>
					)}
					<div className="mt-2.5">
						<SearchInput
							value={searchQuery}
							onChange={(event) => updateSearch(event.target.value)}
							onClear={() => updateSearch('')}
							{...props}
							placeholder="Search icons..."
							aria-label="Search icons"
						/>
					</div>
				</Field>
				<div
					ref={gridRef}
					aria-label="Icon choices"
					className="grid h-[136px] grid-cols-[repeat(auto-fill,minmax(2rem,1fr))] content-start gap-2.5 overflow-auto rounded-md border border-gray-300 p-2 dark:border-gray-600"
					onScroll={(event) => {
						const grid = event.currentTarget;
						if (hasMore && grid.scrollHeight - grid.scrollTop - grid.clientHeight < 64)
							setVisibleCount((count) => Math.min(count + pageSize, filteredIcons.length));
					}}
				>
					{filteredIcons.slice(0, visibleCount).map((iconName) => (
						<button
							type="button"
							aria-label={iconName}
							aria-pressed={selectedValue === iconName}
							title={iconName}
							key={iconName}
							className={[
								'flex size-8 cursor-pointer items-center justify-center rounded-md border p-1',
								selectedValue === iconName
									? 'border-yellow-600 text-yellow-500'
									: 'border-gray-300 text-gray-600 dark:border-gray-300 dark:text-gray-300',
							].join(' ')}
							onClick={() => selectIcon(iconName)}
						>
							<IconView name={iconName} className="size-full" aria-hidden="true" />
						</button>
					))}
					{!filteredIcons.length && (
						<p className="col-span-full text-sm text-slate-500">No icons found.</p>
					)}
					{hasMore && <div ref={sentinelRef} className="col-span-full h-px" aria-hidden="true" />}
				</div>
				<p className="text-xs text-slate-500 dark:text-slate-400" aria-live="polite">
					{filteredIcons.length} icons{hasMore ? ' · scroll for more' : ''}
				</p>
			</div>
			<input type="hidden" name={name} value={selectedValue ?? ''} />
		</>
	);
}
