'use client';

import {
	forwardRef,
	useState,
	useRef,
	ChangeEvent,
	InputHTMLAttributes,
	useImperativeHandle,
} from 'react';
import { Input } from '@/components/base/input';
import clsx from 'clsx';

type MoneyInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> & {
	value?: string;
	defaultValue?: string;
	showCurrency?: boolean;
	onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
};

const MoneyInput = forwardRef<HTMLInputElement, MoneyInputProps>(
	(
		{
			value: controlledValue,
			defaultValue,
			onChange,
			name,
			showCurrency = false,
			className,
			...props
		},
		ref,
	) => {
		const isControlled = controlledValue !== undefined;
		const [internalValue, setInternalValue] = useState(defaultValue ?? '');
		const inputRef = useRef<HTMLInputElement>(null);

		// Let parent access the internal input
		useImperativeHandle(ref, () => inputRef.current as HTMLInputElement);

		const rawValue = isControlled ? controlledValue : internalValue;
		const displayValue = rawValue ? (Math.abs(Number(rawValue)) / 100).toFixed(2) : '';

		const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
			const input = e.target.value;
			const numericInput = input.replace(/\D/g, '');
			const newValue = numericInput ? parseInt(numericInput).toString() : '0';

			if (!isControlled) {
				setInternalValue(newValue);
			}

			if (onChange && inputRef.current) {
				const syntheticEvent = {
					...e,
					target: {
						...inputRef.current,
						value: newValue,
						name,
					},
				} as ChangeEvent<HTMLInputElement>;

				onChange(syntheticEvent);
			}
		};

		return (
			<span data-slot="control" className="relative block w-full">
				<Input
					ref={inputRef}
					value={displayValue}
					onChange={handleChange}
					className={clsx(className, showCurrency && '[&_input]:pl-12')}
					{...props}
				/>
				{showCurrency && (
					<span
						aria-hidden="true"
						className="pointer-events-none absolute inset-y-0 left-3 z-10 flex items-center text-xs font-bold text-[#94a1ad]"
					>
						CHF
					</span>
				)}
				<input type="hidden" name={name} value={rawValue} />
			</span>
		);
	},
);

MoneyInput.displayName = 'MoneyInput';
export default MoneyInput;
