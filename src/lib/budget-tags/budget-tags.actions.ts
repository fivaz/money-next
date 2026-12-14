'use server';

import { revalidatePath } from 'next/cache';
import { fetchAPI } from '@/lib/shared/api.utils.actions';
import { BudgetTagSchema, validateBudgetTags } from './budget-tags.model';

export async function getBudgetTags() {
	return validateBudgetTags(await fetchAPI('budget-tags', { cache: 'no-store' }));
}
export async function saveBudgetTag(input: { id?: number; name: string; color: string }) {
	const saved = BudgetTagSchema.parse(
		await fetchAPI(`budget-tags${input.id ? `/${input.id}` : ''}`, {
			method: input.id ? 'PUT' : 'POST',
			body: JSON.stringify({ name: input.name, color: input.color }),
		}),
	);
	revalidatePath('/budgets');
	revalidatePath('/overview');
	return saved;
}
export async function deleteBudgetTag(id: number) {
	await fetchAPI(`budget-tags/${id}`, { method: 'DELETE' });
	revalidatePath('/budgets');
	revalidatePath('/overview');
}
