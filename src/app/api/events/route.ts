import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET() {
  try {
    const res = await query('SELECT * FROM public.events ORDER BY created_at DESC;');
    return NextResponse.json({ success: true, data: res.rows });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { title, date, category, description, budget, target_contribution, status } = body;

    const res = await query(
      `INSERT INTO public.events (title, date, category, description, budget, target_contribution, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *;`,
      [
        title,
        date || new Date().toISOString().split('T')[0],
        category || 'General',
        description || null,
        budget || 0,
        target_contribution || 0,
        status || 'upcoming',
      ]
    );

    return NextResponse.json({ success: true, data: res.rows[0] });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
