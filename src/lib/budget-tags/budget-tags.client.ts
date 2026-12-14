'use client';
import useSWR, { mutate } from 'swr';
import { validateBudgetTags } from './budget-tags.model';

export const budgetTagsKey = '/api/budget-tags';
export function useBudgetTags() {
	return useSWR(budgetTagsKey, async (url: string) => {
		const response = await fetch(url);
		if (!response.ok) throw new Error('Could not load budget tags.');
		return validateBudgetTags(await response.json());
	});
}
export function refreshBudgetTags() {
	return mutate(budgetTagsKey);
}
