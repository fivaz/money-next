import { z } from 'zod';
import { validateSchema } from '@/lib/shared/shared.model';

export const SourceSchema = z.object({
	id: z.number().int(),
	name: z.string(),
	balance: z.number(),
	icon: z.string(),
	sortOrder: z.number(),
	effectiveDate: z.string().nullable().optional(),
});

export type Source = z.infer<typeof SourceSchema>;

export const validateSources = (data: unknown) => validateSchema(data, SourceSchema, 'source');
