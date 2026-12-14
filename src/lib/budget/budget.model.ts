import { z } from 'zod';
import { validateSchema } from '@/lib/shared/shared.model';

export const BudgetSchema = z.object({
	id: z.number().int(),
	tagIds: z.array(z.number().int()).optional(),
	name: z.string(),
	amount: z.number(),
	baseAmount: z.number().optional(),
	monthlyAmounts: z.array(z.object({ effectiveMonth: z.string(), amount: z.number() })).optional(),
	accumulativeAmount: z.number().optional(),
	isAccumulative: z.boolean(),
	icon: z.string(),
	sortOrder: z.number(),
	parent: z.string().nullable(),
	startAt: z.string().nullable(),
	endAt: z.string().nullable(),
});

export type Budget = z.infer<typeof BudgetSchema>;

export const validateBudgets = (data: unknown) => validateSchema(data, BudgetSchema, 'budget');
