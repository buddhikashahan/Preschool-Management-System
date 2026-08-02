import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET() {
  try {
    const res = await query(`
      SELECT 
        e.*,
        ev.title AS event_title
      FROM public.expenses e
      LEFT JOIN public.events ev ON e.event_id = ev.id
      ORDER BY e.created_at DESC;
    `);
    return NextResponse.json({ success: true, data: res.rows });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { title, category, amount, date, description, receipt_url, receipt_urls, event_id } = body;

    const res = await query(
      `INSERT INTO public.expenses (title, category, amount, date, description, receipt_url, receipt_urls, event_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *;`,
      [
        title,
        category,
        amount || 0,
        date || new Date().toISOString().split('T')[0],
        description || null,
        receipt_url || null,
        JSON.stringify(receipt_urls || []),
        event_id || null,
      ]
    );

    return NextResponse.json({ success: true, data: res.rows[0] });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
