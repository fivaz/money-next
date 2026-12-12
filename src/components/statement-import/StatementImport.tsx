'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { mutate } from 'swr';
import { FileUp, X } from 'lucide-react';
import Button from '@/components/Button';
import { Dialog, DialogTitle } from '@/components/base/dialog';
import type { Account } from '@/lib/account/account.model';
import { matchExchangeAmounts, parseYuhStatement, type PdfPage, type StatementRow, type YuhStatement } from '@/lib/yuh-parser';
import { checkStatement, suggestStatementBudgets, getStatementBudgets, getStatementHistory, saveStatement, undoStatement, type ImportHistory, type ImportBudget } from '@/lib/statement-import/actions';

type PreviewRow = StatementRow & { selected: boolean; budgetId: string; duplicate: boolean; ambiguous: boolean; chfAmount: string; suggestedExchange: boolean; budgetSuggested: boolean };
const field = 'rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-white';
const amount = (cents: number, currency: string) => new Intl.NumberFormat('de-CH', { style: 'currency', currency }).format(cents / 100);
const active = (b: ImportBudget, date: string) => (!b.startAt || b.startAt.slice(0, 7) <= date.slice(0, 7)) && (!b.endAt || b.endAt.slice(0, 7) >= date.slice(0, 7));
async function fingerprint(value: string) {
	const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`yuh:${value}`));
	return [...new Uint8Array(digest)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

export default function StatementImport({ accounts }: { accounts: Account[] }) {
	const router = useRouter();
	const [open, setOpen] = useState(false), [busy, setBusy] = useState(false);
	const [accountId, setAccountId] = useState(accounts[0]?.id?.toString() ?? '');
	const [statement, setStatement] = useState<YuhStatement | null>(null), [rows, setRows] = useState<PreviewRow[]>([]);
	const [hash, setHash] = useState(''), [fileName, setFileName] = useState('');
	const [budgets, setBudgets] = useState<ImportBudget[]>([]);
	const [history, setHistory] = useState<ImportHistory[]>([]), [error, setError] = useState(''), [message, setMessage] = useState('');
	const refreshHistory = async () => setHistory(await getStatementHistory());
	useEffect(() => { if (open) void Promise.all([refreshHistory(), getStatementBudgets().then(setBudgets)]).catch(() => setError('Could not load import history or budgets.')); }, [open]);
	const changed = async () => {
		await mutate((key) => typeof key === 'string' && key.startsWith('/api/'));
		router.refresh();
	};
	async function readFile(file: File) {
		setError(''); setMessage(''); setStatement(null); setRows([]); setHash('');
		if (file.size > 12 * 1024 * 1024) { setError('Please choose a PDF smaller than 12 MB.'); return; }
		setBusy(true);
		try {
			const pdfjs = await import('pdfjs-dist/build/pdf.mjs');
			pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
			const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
			const pages: PdfPage[] = [];
			try {
				const pdf = await task.promise;
				if (pdf.numPages > 100) throw new Error('This PDF has too many pages.');
				for (let i = 1; i <= pdf.numPages; i++) {
					const page = await pdf.getPage(i), content = await page.getTextContent();
					pages.push({ width: page.getViewport({ scale: 1 }).width, items: content.items.filter((item): item is typeof item & { str: string; transform: number[] } => 'str' in item && 'transform' in item) });
				}
			} finally { await task.destroy(); }
			const parsed = parseYuhStatement(pages), accountHash = await fingerprint(parsed.account);
			const eligible = parsed.rows.filter((r) => !r.isExchange);
			const result = await checkStatement(accountHash, eligible.map((r) => ({ reference: r.reference, currency: r.currency })));
			const duplicates = new Set(result.duplicates), frequencies = new Map<string, number>();
			for (const row of eligible) { const key = `${row.currency}:${row.reference}`; frequencies.set(key, (frequencies.get(key) ?? 0) + 1); }
			const links = matchExchangeAmounts(parsed.rows);
			let suggestions: { index: number; budgetId: number }[] = [];
			try { suggestions = await suggestStatementBudgets(parsed.rows.map((r) => r.debit && !r.isExchange ? r.description : '')); }
			catch { setMessage('Could not suggest budgets from past transactions; you can still choose them manually.'); }
			setRows(parsed.rows.map((row, index) => {
				const key = `${row.currency}:${row.reference}`, duplicate = duplicates.has(key);
				const ambiguous = !row.isExchange && (frequencies.get(key) ?? 0) > 1;
				const link = links.find((item) => item.purchaseIndex === index);
				const suggested = suggestions.find((item) => item.index === index);
				const suggestedBudget = budgets.find((b) => b.id === suggested?.budgetId && active(b, row.date));
				return { ...row, duplicate, ambiguous, selected: row.currency === 'CHF' && !row.isExchange && !duplicate && !ambiguous, budgetId: suggestedBudget ? String(suggestedBudget.id) : '', budgetSuggested: !!suggestedBudget, chfAmount: link ? (link.chfAmount / 100).toFixed(2) : '', suggestedExchange: !!link };
			}));
			setStatement({ ...parsed, account: '' }); setHash(accountHash); setFileName(file.name.trim().slice(0, 255) || 'Statement');
		} catch (err) { setError(err instanceof Error ? err.message : 'Could not read this PDF.'); }
		finally { setBusy(false); }
	}
	function update(index: number, change: Partial<PreviewRow>) { setRows((current) => current.map((row, i) => i === index ? { ...row, ...change } : row)); }
	const selected = rows.filter((r) => r.selected);
	const reconciled = !!statement?.checks.length && statement.checks.every((check) => check.valid) && statement.warnings.length === 0;
	const invalid = selected.some((r) => !r.description.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(r.date) || (r.currency !== 'CHF' && (!/^\d+(?:\.\d{1,2})?$/.test(r.chfAmount) || Number(r.chfAmount) <= 0 || Number(r.chfAmount) > 1000000000)));
	async function submit() {
		if (!reconciled || invalid || !selected.length || !accountId) return;
		setBusy(true); setError(''); setMessage('');
		try {
			const result = await saveStatement({ account: hash, fileName, accountId: Number(accountId), rows: selected.map((r) => ({ reference: r.reference, date: r.date, valueDate: r.valueDate, description: r.description.trim(), amount: r.currency === 'CHF' ? r.debit || r.credit : Math.round(Number(r.chfAmount) * 100), sourceCurrency: r.currency, originalAmount: r.debit || r.credit, kind: r.debit ? 'expense' : 'income', budgetId: r.debit && r.budgetId ? Number(r.budgetId) : null })) });
			setStatement(null); setRows([]); setHash('');
			setMessage(`${result.imported} transactions imported${result.skipped ? `; ${result.skipped} already imported` : ''}.`);
			await Promise.all([refreshHistory(), changed()]).catch(() => setError('The import succeeded, but the view could not refresh. Reload the page.'));
		} catch { setError('Could not confirm the import. Reopen the file to check for already imported entries before retrying.'); }
		finally { setBusy(false); }
	}
	async function undo(item: ImportHistory) {
		if (!window.confirm(`Undo this import? Up to ${item.count} imported transactions will be removed.`)) return;
		setBusy(true); setError(''); setMessage('');
		try { const result = await undoStatement(item.id); setMessage(`Import undone. ${result.removed} transactions removed.`); setStatement(null); setRows([]); await Promise.all([refreshHistory(), changed()]); }
		catch { setError('Could not confirm whether the import was undone. Reload the history before retrying.'); } finally { setBusy(false); }
	}
	return <>
		<Button onClick={() => { setError(''); setMessage(''); setOpen(true); }} disabled={!accounts.length}><FileUp className="size-5" /><span>Import statement</span></Button>
		<Dialog open={open} onClose={() => { if (!busy) setOpen(false); }} size="5xl">
			<DialogTitle className="flex items-center justify-between"><span>Import a Yuh statement</span><button type="button" onClick={() => setOpen(false)} disabled={busy} aria-label="Close"><X className="size-5" /></button></DialogTitle>
			<p className="mt-3 text-sm text-gray-600 dark:text-gray-300">Choose a French-language Yuh PDF. The PDF stays in your browser. A fingerprint and transaction references are checked for duplicates.</p>
			<div className="mt-4 flex flex-wrap items-end gap-4"><label className="flex flex-col gap-1 text-sm font-semibold">Import into account<select className={field} value={accountId} onChange={(e) => setAccountId(e.target.value)} disabled={busy}>{accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label><label className="flex flex-col gap-1 text-sm font-semibold">Yuh PDF (up to 12 MB)<input className={field} type="file" accept=".pdf,application/pdf" disabled={busy} onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ''; if (file) void readFile(file); }} /></label></div>
			{busy && <p className="mt-3 text-sm" role="status">Working…</p>}{error && <p className="mt-3 text-sm text-red-600" role="alert">{error}</p>}{message && <p className="mt-3 text-sm text-green-700" role="status">{message}</p>}
			{statement && <><div className="mt-4 space-y-1 text-sm">{statement.checks.map((check) => <p key={check.currency} className={check.valid ? 'text-green-700' : 'text-red-600'}>{check.currency}: {check.valid ? 'Opening and closing balances reconcile' : 'Balance mismatch — import unavailable'}</p>)}{statement.warnings.map((warning, i) => <p className="text-red-600" key={i}>{warning}</p>)}</div>
			<p className="mt-3 text-sm text-gray-600 dark:text-gray-300">Review each entry and optionally choose a budget. Uncheck transfers between your own accounts. Currency exchanges are excluded to avoid double-counting. Foreign-currency entries are unselected; verify the CHF equivalent before importing.</p>
			<div className="mt-4 max-h-96 overflow-auto rounded-md border border-gray-200 dark:border-gray-700"><table className="w-full min-w-[700px] text-left text-sm"><thead className="bg-gray-50 dark:bg-gray-800"><tr><th className="p-2">Select</th><th className="p-2">Transaction</th><th className="p-2">Amount</th><th className="p-2">Budget / status</th></tr></thead><tbody>{rows.map((r, i) => <tr className="border-t border-gray-200 dark:border-gray-700" key={`${r.currency}-${r.reference}-${i}`}><td className="p-2 align-top"><input type="checkbox" aria-label={`Select ${r.description}, ${r.date}`} checked={r.selected} disabled={busy || r.isExchange || r.duplicate || r.ambiguous} onChange={(e) => update(i, { selected: e.target.checked })} /></td><td className="space-y-1 p-2">{r.isExchange || r.duplicate || r.ambiguous ? <><div>{r.description}</div><div>{r.date}</div></> : <><input className={`${field} w-full`} aria-label={`Description for transaction ${i + 1}`} value={r.description} maxLength={100} disabled={!r.selected || busy} onChange={(e) => update(i, { description: e.target.value, ...(r.budgetSuggested ? { budgetId: '', budgetSuggested: false } : {}) })} /><input className={field} type="date" aria-label={`Date for transaction ${i + 1}`} value={r.date} disabled={!r.selected || busy} onChange={(e) => { const date = e.target.value, budget = budgets.find((b) => String(b.id) === r.budgetId); update(i, { date, ...(budget && !active(budget, date) ? { budgetId: '', budgetSuggested: false } : {}) }); }} /></>}<div className="text-xs text-gray-500">{r.type}{r.valueDate && r.valueDate !== r.date ? ` · Value date ${r.valueDate}` : ''}</div></td><td className="p-2 align-top whitespace-nowrap">{r.debit ? '−' : '+'}{amount(r.debit || r.credit, r.currency)}{r.currency !== 'CHF' && !r.isExchange && !r.duplicate && !r.ambiguous && <label className="mt-2 flex flex-col text-xs">CHF equivalent<input className={`${field} w-28`} aria-label={`CHF equivalent for transaction ${i + 1}`} type="number" min="0.01" step="0.01" value={r.chfAmount} disabled={!r.selected || busy} onChange={(e) => update(i, { chfAmount: e.target.value, suggestedExchange: false })} />{r.suggestedExchange && <span>Suggested; verify</span>}</label>}</td><td className="p-2 align-top">{r.isExchange ? 'Currency exchange' : r.duplicate ? 'Already imported' : r.ambiguous ? 'Duplicate reference — review required' : r.debit ? <select className={field} aria-label={`Budget for ${r.description}, ${r.date}`} value={r.budgetId} disabled={!r.selected || busy} onChange={(e) => update(i, { budgetId: e.target.value, budgetSuggested: false })}><option value="">No budget</option>{budgets.filter((b) => active(b, r.date)).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select> : 'Income'}{r.budgetSuggested && <div className="mt-1 text-xs text-gray-500">Matched to past transactions</div>}</td></tr>)}</tbody></table></div>
			<div className="mt-4 flex flex-wrap items-center justify-between gap-3"><span className="text-sm">{selected.length} selected{invalid ? ' · Check the selected entries' : ''}</span><Button color="primary" disabled={busy || !reconciled || invalid || !selected.length || !accountId} onClick={() => void submit()}>Import selected</Button></div></>}
			{history.length > 0 && <div className="mt-6 border-t border-gray-200 pt-4 dark:border-gray-700"><h3 className="font-semibold">Import history</h3>{history.map((item) => <div key={item.id} className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm"><span>{item.fileName} · {new Date(item.createdAt).toLocaleString()} · {item.count} transactions</span><Button disabled={busy} onClick={() => void undo(item)}>Undo import</Button></div>)}</div>}
		</Dialog>
	</>;
}
