import { z } from 'zod';
import { validateSchema } from '@/lib/shared/shared.model';
import { BudgetSchema } from '@/lib/budget/budget.model';
import { AccountSchema } from '@/lib/account/account.model';

const TransactionSchema = z.object({
	id: z.number().int(),
	tagIds: z.array(z.number().int()).optional(),
	description: z.string(),
	amount: z.number(),
	date: z.string().datetime(),
	// optional
	budget: BudgetSchema.nullable(),
	// Two or more entries indicate a split; a single budget uses budget and amount above.
	allocations: z
		.array(
			z.object({
				id: z.number().int().optional(),
				budget: BudgetSchema.nullable(),
				amount: z.number(),
				description: z.string().nullable().optional(),
				referenceDate: z.string().nullable().optional(),
			}),
		)
		.optional(),
	account: AccountSchema,
	destination: AccountSchema.nullable(),
	isPaid: z.boolean(),
	// ✅ Accept either YYYY-MM-DD or empty string
	referenceDate: z.union([
		z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be in YYYY-MM-DD format'),
		z.literal(''),
	]),
	spreadStart: z.union([
		z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be in YYYY-MM-DD format'),
		z.literal(''),
	]),
	spreadEnd: z.union([
		z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be in YYYY-MM-DD format'),
		z.literal(''),
	]),
});

const PaginatedTransactionSchema = z.object({
	content: z.array(TransactionSchema),
	pageable: z.object({
		pageNumber: z.number(),
		pageSize: z.number(),
	}),
	totalPages: z.number(),
});

export type Transaction = z.infer<typeof TransactionSchema>;

export type PaginatedTransactions = z.infer<typeof PaginatedTransactionSchema>;

export const validateTransactions = (data: unknown) =>
	validateSchema(data, TransactionSchema, 'transaction');

export const validatePaginatedTransactions = (data: unknown): PaginatedTransactions => {
	const result = PaginatedTransactionSchema.safeParse(data);
	if (result.success) {
		return result.data;
	} else {
		console.warn(`Invalid type`, {
			item: result.data,
			errors: result.error.format(),
		});
		return result.data as unknown as PaginatedTransactions;
	}
};
