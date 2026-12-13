'use client';

import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { XIcon } from 'lucide-react';

type Failure = { id: number; message: string };
const FeedbackContext = createContext<((message: string) => void) | null>(null);
let nextFailureId = 0;

export function MutationFeedbackProvider({ children }: { children: ReactNode }) {
	const [failures, setFailures] = useState<Failure[]>([]);
	const reportFailure = useCallback((message: string) => {
		setFailures((current) => [...current, { id: ++nextFailureId, message }]);
	}, []);
	return (
		<FeedbackContext.Provider value={reportFailure}>
			{children}
			<div className="fixed right-4 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] left-4 z-50 flex flex-col gap-2 sm:right-6 sm:bottom-6 sm:left-auto sm:w-96">
				{failures.map(({ id, message }) => (
					<div
						key={id}
						role="alert"
						className="flex items-start gap-3 rounded-xl border border-red-200 bg-white p-4 text-sm text-red-800 shadow-lg dark:border-red-800 dark:bg-slate-800 dark:text-red-200"
					>
						<p className="flex-1">{message}</p>
						<button
							type="button"
							aria-label="Dismiss error"
							onClick={() => setFailures((items) => items.filter((item) => item.id !== id))}
						>
							<XIcon className="size-4" />
						</button>
					</div>
				))}
			</div>
		</FeedbackContext.Provider>
	);
}

export function useMutationFeedback() {
	const reportFailure = useContext(FeedbackContext);
	if (!reportFailure)
		throw new Error('useMutationFeedback must be used within a MutationFeedbackProvider');
	return reportFailure;
}
