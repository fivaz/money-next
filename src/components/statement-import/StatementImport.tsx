'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { mutate } from 'swr';
import {
	AlertCircle,
	ArrowDownToLine,
	Check,
	CheckCircle2,
	ChevronDown,
	FileText,
	FileUp,
	Info,
	LoaderCircle,
	ShieldCheck,
	X,
} from 'lucide-react';
import Button from '@/components/Button';
import { headerActionSize } from '@/components/PageHeaderCreateContent';
import { usePrompt } from '@/components/Prompt/PromptContext';
import { Dialog, DialogTitle } from '@/components/base/dialog';
import { Listbox, ListboxOption } from '@/components/base/listbox';
import IconView from '@/components/icon-picker/IconView';
import type { Account } from '@/lib/account/account.model';
import { statementPositions } from '@/lib/statement-import/statement-order';
import {
	matchExchangeAmounts,
	parseYuhStatement,
	type PdfPage,
	type StatementRow,
	type YuhStatement,
} from '@/lib/yuh-parser';
import {
	checkStatement,
	suggestStatementBudgets,
	getStatementBudgets,
	getStatementHistory,
	saveStatement,
	undoStatement,
	type ImportHistory,
	type ImportBudget,
} from '@/lib/statement-import/actions';

type PreviewRow = StatementRow & {
	selected: boolean;
	budgetId: string;
	duplicate: boolean;
	ambiguous: boolean;
	chfAmount: string;
	suggestedExchange: boolean;
	budgetSuggested: boolean;
};
const field =
	'min-h-11 w-full rounded-lg border border-gray-200 bg-white px-3 py-[calc(--spacing(2.5)-1px)] text-base/6 text-gray-900 shadow-sm outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 disabled:opacity-60 sm:min-h-9 sm:py-[calc(--spacing(1.5)-1px)] sm:text-sm/6 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100';
const money = (cents: number, currency: string) =>
	new Intl.NumberFormat('de-CH', { style: 'currency', currency }).format(cents / 100);
const active = (b: ImportBudget, date: string) =>
	(!b.startAt || b.startAt.slice(0, 7) <= date.slice(0, 7)) &&
	(!b.endAt || b.endAt.slice(0, 7) >= date.slice(0, 7));
async function fingerprint(value: string) {
	const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`yuh:${value}`));
	return [...new Uint8Array(digest)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

export default function StatementImport({
	accounts,
	headerAction = false,
}: {
	accounts: Account[];
	headerAction?: boolean;
}) {
	const router = useRouter();
	const { createPrompt } = usePrompt();
	const [open, setOpen] = useState(false),
		[busy, setBusy] = useState(false);
	const [accountId, setAccountId] = useState(accounts[0]?.id?.toString() ?? '');
	const [statement, setStatement] = useState<YuhStatement | null>(null),
		[rows, setRows] = useState<PreviewRow[]>([]);
	const [hash, setHash] = useState(''),
		[fileName, setFileName] = useState('');
	const [budgets, setBudgets] = useState<ImportBudget[]>([]);
	const [history, setHistory] = useState<ImportHistory[]>([]),
		[error, setError] = useState(''),
		[message, setMessage] = useState('');
	const refreshHistory = async () => setHistory(await getStatementHistory());
	useEffect(() => {
		if (open)
			void Promise.all([refreshHistory(), getStatementBudgets().then(setBudgets)]).catch(() =>
				setError('Could not load import history or budgets.'),
			);
	}, [open]);
	const closeForm = () => {
		if (busy) return;
		setOpen(false);
		setStatement(null);
		setRows([]);
		setHash('');
		setFileName('');
		setError('');
		setMessage('');
		setAccountId(accounts[0]?.id?.toString() ?? '');
		setBudgets([]);
		setHistory([]);
	};
	const changed = async () => {
		await mutate((key) => typeof key === 'string' && key.startsWith('/api/'));
		router.refresh();
	};
	async function readFile(file: File) {
		setError('');
		setMessage('');
		setStatement(null);
		setRows([]);
		setHash('');
		setFileName('');
		if (file.size > 12 * 1024 * 1024) {
			setError('Please choose a PDF smaller than 12 MB.');
			return;
		}
		setBusy(true);
		try {
			const pdfjs = await import('pdfjs-dist/build/pdf.mjs');
			pdfjs.GlobalWorkerOptions.workerSrc = new URL(
				'pdfjs-dist/build/pdf.worker.min.mjs',
				import.meta.url,
			).toString();
			const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
			const pages: PdfPage[] = [];
			try {
				const pdf = await task.promise;
				if (pdf.numPages > 100) throw new Error('This PDF has too many pages.');
				for (let i = 1; i <= pdf.numPages; i++) {
					const page = await pdf.getPage(i),
						content = await page.getTextContent();
					pages.push({
						width: page.getViewport({ scale: 1 }).width,
						items: content.items.filter(
							(item): item is typeof item & { str: string; transform: number[] } =>
								'str' in item && 'transform' in item,
						),
					});
				}
			} finally {
				await task.destroy();
			}
			const parsed = parseYuhStatement(pages),
				accountHash = await fingerprint(parsed.account);
			const eligible = parsed.rows.filter((r) => !r.isExchange);
			const result = await checkStatement(
				accountHash,
				eligible.map((r) => ({ reference: r.reference, currency: r.currency })),
			);
			const duplicates = new Set(result.duplicates),
				frequencies = new Map<string, number>();
			for (const row of eligible) {
				const key = `${row.currency}:${row.reference}`;
				frequencies.set(key, (frequencies.get(key) ?? 0) + 1);
			}
			const links = matchExchangeAmounts(parsed.rows);
			let suggestions: { index: number; budgetId: number }[] = [];
			try {
				suggestions = await suggestStatementBudgets(
					parsed.rows.map((r) => (r.debit && !r.isExchange ? r.description : '')),
				);
			} catch {
				setMessage(
					'Could not suggest budgets from past transactions; you can still choose them manually.',
				);
			}
			setRows(
				parsed.rows.map((row, index) => {
					const key = `${row.currency}:${row.reference}`,
						duplicate = duplicates.has(key);
					const ambiguous = !row.isExchange && (frequencies.get(key) ?? 0) > 1;
					const link = links.find((item) => item.purchaseIndex === index);
					const suggested = suggestions.find((item) => item.index === index);
					const suggestedBudget = budgets.find(
						(b) => b.id === suggested?.budgetId && active(b, row.date),
					);
					return {
						...row,
						duplicate,
						ambiguous,
						selected: row.currency === 'CHF' && !row.isExchange && !duplicate && !ambiguous,
						budgetId: suggestedBudget ? String(suggestedBudget.id) : '',
						budgetSuggested: !!suggestedBudget,
						chfAmount: link ? (link.chfAmount / 100).toFixed(2) : '',
						suggestedExchange: !!link,
					};
				}),
			);
			setStatement({ ...parsed, account: '' });
			setHash(accountHash);
			setFileName(file.name.trim().slice(0, 255) || 'Statement');
		} catch (err) {
			setError(err instanceof Error ? err.message : 'Could not read this PDF.');
		} finally {
			setBusy(false);
		}
	}
	function update(index: number, change: Partial<PreviewRow>) {
		setRows((current) => current.map((row, i) => (i === index ? { ...row, ...change } : row)));
	}
	const selected = rows.filter((r) => r.selected);
	const positions = statementPositions(rows);
	const invalidOrder = rows.some(
		(row, index) => row.selected && (positions[index] === null || positions[index]! > 720),
	);
	const reconciled =
		!!statement?.checks.length &&
		statement.checks.every((check) => check.valid) &&
		statement.warnings.length === 0;
	const invalid = selected.some(
		(r) =>
			!r.description.trim() ||
			!/^\d{4}-\d{2}-\d{2}$/.test(r.date) ||
			(r.currency !== 'CHF' &&
				(!/^\d+(?:\.\d{1,2})?$/.test(r.chfAmount) ||
					Number(r.chfAmount) <= 0 ||
					Number(r.chfAmount) > 1000000000)),
	);
	async function submit() {
		if (!reconciled || invalid || invalidOrder || !selected.length || !accountId) return;
		setBusy(true);
		setError('');
		setMessage('');
		try {
			const result = await saveStatement({
				account: hash,
				fileName,
				accountId: Number(accountId),
				rows: rows.flatMap((r, index) =>
					r.selected
						? [
								{
									reference: r.reference,
									date: r.date,
									valueDate: r.valueDate,
									description: r.description.trim(),
									amount:
										r.currency === 'CHF'
											? r.debit || r.credit
											: Math.round(Number(r.chfAmount) * 100),
									sourceCurrency: r.currency,
									originalAmount: r.debit || r.credit,
									kind: r.debit ? 'expense' : 'income',
									budgetId: r.debit && r.budgetId ? Number(r.budgetId) : null,
									statementOrder: positions[index]!,
								},
							]
						: [],
				),
			});
			setStatement(null);
			setRows([]);
			setHash('');
			setFileName('');
			setMessage(
				`${result.imported} transactions imported${result.skipped ? `; ${result.skipped} already imported` : ''}.`,
			);
			await Promise.all([refreshHistory(), changed()]).catch(() =>
				setError('The import succeeded, but the view could not refresh. Reload the page.'),
			);
		} catch {
			setError(
				'Could not confirm the import. Reopen the file to check for already imported entries before retrying.',
			);
		} finally {
			setBusy(false);
		}
	}
	async function undo(item: ImportHistory) {
		const confirmed = await createPrompt({
			title: 'Undo this import?',
			message: `Up to ${item.count} imported transactions will be removed.`,
			confirmText: 'Undo import',
		});
		if (!confirmed) return;
		setBusy(true);
		setError('');
		setMessage('');
		try {
			const result = await undoStatement(item.id);
			setMessage(`Import undone. ${result.removed} transactions removed.`);
			setStatement(null);
			setRows([]);
			setHash('');
			setFileName('');
			await Promise.all([refreshHistory(), changed()]);
		} catch {
			setError(
				'Could not confirm whether the import was undone. Reload the history before retrying.',
			);
		} finally {
			setBusy(false);
		}
	}
	// Explain the same conditions used to enable the import action.
	const issues: string[] = [];
	if (!accountId) issues.push('Choose an account to import into.');
	if (statement && (!statement.checks.length || statement.checks.some((check) => !check.valid)))
		issues.push('The statement balances do not reconcile. Check the file before importing.');
	if (statement?.warnings.length) issues.push('Some statement entries could not be read safely.');
	if (!selected.length) issues.push('Select at least one eligible transaction.');
	if (invalid)
		issues.push('Check the descriptions, dates, and CHF equivalents of selected transactions.');
	if (invalidOrder)
		issues.push(
			'Entries after the first 721 on a date cannot be assigned one-minute intervals before noon.',
		);
	const ignoredCount = rows.filter(
		(row) => row.isExchange || row.duplicate || row.ambiguous,
	).length;
	return (
		<>
			<Button
				size={headerAction ? headerActionSize : undefined}
				aria-label="Import statement"
				onClick={() => {
					setError('');
					setMessage('');
					setOpen(true);
				}}
				disabled={!accounts.length}
			>
				<FileUp className="size-4" aria-hidden="true" />
				<span className={headerAction ? 'sr-only whitespace-nowrap md:not-sr-only' : undefined}>
					Import statement
				</span>
			</Button>
			<Dialog open={open} onClose={closeForm} size="5xl" className="overflow-hidden !p-0">
				<div className="flex max-h-[92vh] flex-col">
					<header className="flex items-start justify-between gap-4 border-b border-gray-100 px-5 py-5 sm:px-8 dark:border-gray-700">
						<div className="flex items-start gap-3">
							<div className="hidden rounded-xl bg-amber-100 p-2.5 text-amber-700 sm:block dark:bg-amber-500/15 dark:text-amber-300">
								<FileUp className="size-5" />
							</div>
							<div>
								<p className="mb-1 text-xs font-semibold tracking-widest text-amber-700 uppercase dark:text-amber-400">
									Transactions
								</p>
								<DialogTitle className="!text-xl">Import a Yuh statement</DialogTitle>
								<p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
									Review your transactions before adding them to Money.
								</p>
							</div>
						</div>
						<button
							type="button"
							className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
							onClick={closeForm}
							disabled={busy}
							aria-label="Close"
						>
							<X className="size-5" />
						</button>
					</header>
					<div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-8">
						<div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
							<label className="flex flex-col gap-2 text-sm font-semibold text-gray-800 dark:text-gray-200">
								Import into account
								<span className="relative">
									<select
										className={`${field} appearance-none pr-9`}
										value={accountId}
										onChange={(e) => setAccountId(e.target.value)}
										disabled={busy}
									>
										{accounts.map((account) => (
											<option key={account.id} value={account.id}>
												{account.name}
											</option>
										))}
									</select>
									<ChevronDown className="pointer-events-none absolute top-3 right-3 size-4 text-gray-500" />
								</span>
								<span className="font-normal text-gray-500 dark:text-gray-400">
									The account these transactions belong to.
								</span>
							</label>
							<div>
								<p className="mb-2 text-sm font-semibold text-gray-800 dark:text-gray-200">
									Statement file
								</p>
								<label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-amber-300 bg-amber-50/60 p-3 hover:bg-amber-50 dark:border-amber-700 dark:bg-amber-500/5 dark:hover:bg-amber-500/10">
									<span className="rounded-lg bg-white p-2 text-amber-700 shadow-sm dark:bg-gray-800 dark:text-amber-300">
										<FileText className="size-5" />
									</span>
									<span className="min-w-0 flex-1">
										<span className="block truncate text-sm font-semibold text-gray-900 dark:text-gray-100">
											{fileName || 'Choose a Yuh PDF'}
										</span>
										<span className="mt-0.5 block text-xs text-gray-500 dark:text-gray-400">
											French-language PDF · up to 12 MB
										</span>
									</span>
									<span className="text-sm font-semibold text-amber-700 dark:text-amber-300">
										{fileName ? 'Change' : 'Browse'}
									</span>
									<input
										className="sr-only"
										type="file"
										accept=".pdf,application/pdf"
										aria-label="Choose a Yuh PDF"
										disabled={busy}
										onChange={(e) => {
											const file = e.target.files?.[0];
											e.target.value = '';
											if (file) void readFile(file);
										}}
									/>
								</label>
							</div>
						</div>
						<p className="flex items-start gap-2 text-xs leading-5 text-gray-500 dark:text-gray-400">
							<ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" />
							The PDF stays in your browser. A fingerprint and transaction references are checked
							for duplicates; transaction descriptions may be used to suggest budgets.
						</p>
						{busy && (
							<p
								className="flex items-center gap-2 rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-600 dark:bg-gray-800 dark:text-gray-300"
								role="status"
							>
								<LoaderCircle className="size-4 animate-spin" /> Working…
							</p>
						)}
						{error && (
							<p
								className="flex items-start gap-2 rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-800 dark:bg-red-500/10 dark:text-red-300"
								role="alert"
							>
								<AlertCircle className="mt-0.5 size-4 shrink-0" />
								{error}
							</p>
						)}
						{message && (
							<p
								className="flex items-start gap-2 rounded-lg bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300"
								role="status"
							>
								<CheckCircle2 className="mt-0.5 size-4 shrink-0" />
								{message}
							</p>
						)}
						{statement && (
							<section aria-labelledby="review-heading" className="space-y-4">
								<div className="flex flex-wrap items-end justify-between gap-3">
									<div>
										<p className="text-xs font-semibold tracking-wider text-gray-400 uppercase">
											Ready to review
										</p>
										<h3
											id="review-heading"
											className="mt-1 text-lg font-semibold text-gray-900 dark:text-gray-100"
										>
											Statement transactions
										</h3>
										<p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
											{selected.length} selected · {rows.length} found
											{ignoredCount ? ` · ${ignoredCount} unavailable` : ''}
										</p>
									</div>
								</div>
								<div className="flex flex-wrap gap-2">
									{statement.checks.map((check) => (
										<span
											key={check.currency}
											className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${check.valid ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300' : 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300'}`}
										>
											{check.valid ? (
												<CheckCircle2 className="size-3.5" />
											) : (
												<AlertCircle className="size-3.5" />
											)}
											{check.currency}: {check.valid ? 'balances match' : 'balance mismatch'}
										</span>
									))}
								</div>
								{!budgets.length && (
									<p className="flex items-start gap-2 rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-600 dark:bg-gray-800 dark:text-gray-300">
										<Info className="mt-0.5 size-4 shrink-0" />
										No budgets available. Transactions can be imported without one.
									</p>
								)}
								<p className="text-sm leading-6 text-gray-500 dark:text-gray-400">
									Budgets are optional. Unselect transfers between your own accounts. Currency
									exchange entries are excluded to avoid double-counting; foreign-currency entries
									require a verified CHF equivalent. Times are assigned to preserve statement order;
									they are not bank-provided times.
								</p>
								<div className="overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700">
									<div className="hidden grid-cols-[28px_minmax(0,1.5fr)_minmax(100px,.65fr)_minmax(145px,.8fr)] gap-4 bg-gray-50 px-4 py-2.5 text-xs font-semibold tracking-wide text-gray-500 uppercase md:grid dark:bg-gray-800">
										<span aria-hidden="true" />
										<span>Transaction</span>
										<span>Amount</span>
										<span>
											Budget <span className="font-normal normal-case">(optional)</span>
										</span>
									</div>
									<ul className="divide-y divide-gray-100 dark:divide-gray-700">
										{rows.map((row, i) => {
											const locked = row.isExchange || row.duplicate || row.ambiguous;
											return (
												<li
													className={`grid grid-cols-[24px_minmax(0,1fr)] gap-x-3 gap-y-2 px-4 py-4 md:grid-cols-[28px_minmax(0,1.5fr)_minmax(100px,.65fr)_minmax(145px,.8fr)] md:gap-4 ${locked ? 'bg-gray-50/70 text-gray-500 dark:bg-gray-800/30' : ''}`}
													key={`${row.currency}-${row.reference}-${i}`}
												>
													<div className="pt-1.5">
														<input
															type="checkbox"
															className="size-4 accent-amber-600"
															aria-label={`Select ${row.description}, ${row.date}`}
															checked={row.selected}
															disabled={busy || locked}
															onChange={(e) => update(i, { selected: e.target.checked })}
														/>
													</div>
													<div className="min-w-0 space-y-2">
														{locked ? (
															<>
																<p className="text-sm font-semibold">{row.description}</p>
																<p className="text-sm">{row.date}</p>
															</>
														) : (
															<>
																<input
																	className={field}
																	aria-label={`Description for transaction ${i + 1}`}
																	value={row.description}
																	maxLength={100}
																	disabled={!row.selected || busy}
																	onChange={(e) =>
																		update(i, {
																			description: e.target.value,
																			...(row.budgetSuggested
																				? { budgetId: '', budgetSuggested: false }
																				: {}),
																		})
																	}
																/>
																<input
																	className={`${field} max-w-48`}
																	type="date"
																	aria-label={`Date for transaction ${i + 1}`}
																	value={row.date}
																	disabled={!row.selected || busy}
																	onChange={(e) => {
																		const date = e.target.value,
																			budget = budgets.find(
																				(item) => String(item.id) === row.budgetId,
																			);
																		update(i, {
																			date,
																			...(budget && !active(budget, date)
																				? { budgetId: '', budgetSuggested: false }
																				: {}),
																		});
																	}}
																/>
															</>
														)}
														<p className="text-xs text-gray-500 dark:text-gray-400">
															{row.type}
															{row.valueDate && row.valueDate !== row.date
																? ` · Value date ${row.valueDate}`
																: ''}
														</p>
													</div>
													<div className="col-start-2 md:col-auto">
														<p
															className={`text-sm font-semibold whitespace-nowrap ${row.credit ? 'text-emerald-700 dark:text-emerald-400' : 'text-gray-900 dark:text-gray-100'}`}
														>
															{row.debit ? '−' : '+'}
															{money(row.debit || row.credit, row.currency)}
														</p>
														{row.currency !== 'CHF' && !locked && (
															<label className="mt-2 flex flex-col gap-1 text-xs font-medium text-gray-600 dark:text-gray-400">
																CHF equivalent
																<input
																	className={field}
																	aria-label={`CHF equivalent for transaction ${i + 1}`}
																	type="number"
																	min="0.01"
																	step="0.01"
																	value={row.chfAmount}
																	disabled={!row.selected || busy}
																	onChange={(e) =>
																		update(i, {
																			chfAmount: e.target.value,
																			suggestedExchange: false,
																		})
																	}
																/>
																{row.suggestedExchange && <span>Suggested; verify</span>}
															</label>
														)}
													</div>
													<div className="col-start-2 md:col-auto">
														{row.isExchange ? (
															<span className="text-xs font-medium text-gray-500">
																Currency exchange · excluded
															</span>
														) : row.duplicate ? (
															<span className="text-xs font-medium text-gray-500">
																Already imported
															</span>
														) : row.ambiguous ? (
															<span className="text-xs font-medium text-red-600">
																Duplicate reference · review required
															</span>
														) : row.debit ? (
															<>
																<Listbox
																	aria-label={`Budget for ${row.description}, ${row.date}`}
																	value={row.budgetId}
																	disabled={!row.selected || busy}
																	onChange={(budgetId: string) =>
																		update(i, { budgetId, budgetSuggested: false })
																	}
																>
																	<ListboxOption value="" className="flex gap-2">
																		<IconView
																			name=""
																			className="size-4 shrink-0"
																			aria-hidden="true"
																		/>
																		<span className="truncate">No budget</span>
																	</ListboxOption>
																	{budgets
																		.filter((budget) => active(budget, row.date))
																		.map((budget) => (
																			<ListboxOption
																				key={budget.id}
																				value={String(budget.id)}
																				className="flex gap-2"
																			>
																				<IconView
																					name={budget.icon}
																					className="size-4 shrink-0"
																					aria-hidden="true"
																				/>
																				<span className="truncate">{budget.name}</span>
																			</ListboxOption>
																		))}
																</Listbox>
																{row.budgetSuggested && (
																	<p className="mt-1 text-xs text-gray-500">
																		Matched to past transactions
																	</p>
																)}
															</>
														) : (
															<span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
																<Check className="size-3.5" /> Income
															</span>
														)}
													</div>
												</li>
											);
										})}
									</ul>
								</div>
								{issues.length > 0 && (
									<div
										className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-500/10 dark:text-amber-200"
										role="status"
									>
										<p className="flex items-center gap-2 font-semibold">
											<AlertCircle className="size-4" /> Before importing
										</p>
										<ul className="mt-1.5 list-disc space-y-1 pl-6">
											{issues.map((issue) => (
												<li key={issue}>{issue}</li>
											))}
											{statement.warnings.map((warning, index) => (
												<li key={`${warning}-${index}`}>{warning}</li>
											))}
										</ul>
									</div>
								)}
							</section>
						)}
						{history.length > 0 && (
							<section className="border-t border-gray-100 pt-4 dark:border-gray-700">
								<h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
									Previous imports
								</h3>
								<div className="mt-2 divide-y divide-gray-100 dark:divide-gray-700">
									{history.map((item) => (
										<div
											key={item.id}
											className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"
										>
											<span className="text-gray-600 dark:text-gray-400">
												{item.fileName} · {new Date(item.createdAt).toLocaleString()} · {item.count}{' '}
												transactions
											</span>
											<button
												type="button"
												className="font-semibold text-amber-700 hover:text-amber-800 disabled:opacity-50 dark:text-amber-300"
												disabled={busy}
												onClick={() => void undo(item)}
											>
												Undo import
											</button>
										</div>
									))}
								</div>
							</section>
						)}
					</div>
					<footer className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 bg-gray-50/80 px-5 py-4 sm:px-8 dark:border-gray-700 dark:bg-gray-800/50">
						<div className="text-sm text-gray-500 dark:text-gray-400">
							{statement
								? `${selected.length} transaction${selected.length === 1 ? '' : 's'} selected`
								: 'Choose a statement to get started'}
							{statement && issues.length > 0 && (
								<p className="mt-1 text-xs text-amber-700 dark:text-amber-300">{issues[0]}</p>
							)}
						</div>
						<div className="flex items-center gap-2">
							<Button onClick={closeForm} disabled={busy}>
								Cancel
							</Button>
							<Button
								color="primary"
								disabled={busy || !statement || issues.length > 0}
								onClick={() => void submit()}
							>
								<ArrowDownToLine className="size-4" /> Import selected
							</Button>
						</div>
					</footer>
				</div>
			</Dialog>
		</>
	);
}
