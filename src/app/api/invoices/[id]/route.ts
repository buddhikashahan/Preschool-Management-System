import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { title, amount, due_date, status, paid_at } = body;

    const paidTimestamp = status === 'paid' ? (paid_at || new Date().toISOString()) : null;

    const res = await query(
      `UPDATE public.invoices
       SET title = COALESCE($1, title),
           amount = COALESCE($2, amount),
           due_date = COALESCE($3, due_date),
           status = COALESCE($4, status),
           paid_at = $5,
           updated_at = NOW()
       WHERE id = $6
       RETURNING *;`,
      [title, amount, due_date, status, paidTimestamp, id]
    );

    return NextResponse.json({ success: true, data: res.rows[0] });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await query('DELETE FROM public.invoices WHERE id = $1;', [id]);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
