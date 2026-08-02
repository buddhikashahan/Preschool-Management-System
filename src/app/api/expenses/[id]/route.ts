import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { title, category, amount, date, description, receipt_url, receipt_urls, event_id } = body;

    const res = await query(
      `UPDATE public.expenses
       SET title = COALESCE($1, title),
           category = COALESCE($2, category),
           amount = COALESCE($3, amount),
           date = COALESCE($4, date),
           description = COALESCE($5, description),
           receipt_url = COALESCE($6, receipt_url),
           receipt_urls = COALESCE($7, receipt_urls),
           event_id = $8,
           updated_at = NOW()
       WHERE id = $9
       RETURNING *;`,
      [
        title,
        category,
        amount,
        date,
        description,
        receipt_url,
        receipt_urls ? JSON.stringify(receipt_urls) : null,
        event_id || null,
        id,
      ]
    );

    return NextResponse.json({ success: true, data: res.rows[0] });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await query('DELETE FROM public.expenses WHERE id = $1;', [id]);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
