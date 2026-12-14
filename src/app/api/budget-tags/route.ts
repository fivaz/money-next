import { NextResponse } from 'next/server';
import { getBudgetTags } from '@/lib/budget-tags/budget-tags.actions';

export async function GET() {
	return NextResponse.json(await getBudgetTags());
}
