import { z } from 'zod';

export const BudgetTagSchema = z.object({
	id: z.number().int(),
	name: z.string(),
	color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
	budgetIds: z.array(z.number().int()),
});
export type BudgetTag = z.infer<typeof BudgetTagSchema>;
export const validateBudgetTags = (data: unknown): BudgetTag[] =>
	z.array(BudgetTagSchema).parse(data);
