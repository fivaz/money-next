import { NextRequest, NextResponse } from 'next/server';
import { fetchAPIWithQuery } from '@/lib/shared/api.utils.actions';

export async function GET(request: NextRequest) {
	try {
		return NextResponse.json(await fetchAPIWithQuery(request, 'transactions/overview'));
	} catch {
		return NextResponse.json({ message: 'Could not load forecast transactions' }, { status: 502 });
	}
}
