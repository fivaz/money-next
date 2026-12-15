import { NextRequest, NextResponse } from 'next/server';
import { fetchAPIWithQuery } from '@/lib/shared/api.utils.actions';
import { validateBudgets } from '@/lib/budget/budget.model';

export async function GET(request: NextRequest) {
	const data = await fetchAPIWithQuery(request, 'budgets/with-carry-over');
	return NextResponse.json(validateBudgets(data));
}
