'use client';

import { useState } from 'react';
import { CircleUser, X } from 'lucide-react';
import { Dialog, DialogTitle } from '@/components/base/dialog';
import MobileUserInfo from '@/components/Navbar/MobileUserInfo';

export default function MobileProfile() {
	const [open, setOpen] = useState(false);

	return (
		<div className="ml-2 flex items-center sm:hidden">
			<button
				type="button"
				aria-label="Open profile"
				onClick={() => setOpen(true)}
				className="rounded-full p-1 text-yellow-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow-500"
			>
				<CircleUser className="size-7" aria-hidden="true" />
			</button>
			<Dialog open={open} onClose={setOpen} size="sm">
				<div className="flex items-center justify-between gap-4">
					<DialogTitle>Profile</DialogTitle>
					<button
						type="button"
						aria-label="Close profile"
						onClick={() => setOpen(false)}
						className="rounded-md p-1 text-gray-500 focus-visible:outline-2 focus-visible:outline-yellow-500 dark:text-gray-400"
					>
						<X className="size-5" aria-hidden="true" />
					</button>
				</div>
				<MobileUserInfo />
			</Dialog>
		</div>
	);
}
