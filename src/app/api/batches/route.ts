import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET() {
  try {
    const res = await query('SELECT * FROM public.batches ORDER BY created_at DESC;');
    return NextResponse.json({ success: true, data: res.rows });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { name, start_date, end_date, status } = body;
    const res = await query(
      `INSERT INTO public.batches (name, start_date, end_date, status)
       VALUES ($1, $2, $3, $4)
       RETURNING *;`,
      [name, start_date || null, end_date || null, status || 'active']
    );
    return NextResponse.json({ success: true, data: res.rows[0] });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
