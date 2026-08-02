import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const {
      title,
      date,
      category,
      description,
      budget,
      target_contribution,
      total_collected,
      total_expenses,
      status,
      surplus_transferred,
      surplus_amount,
    } = body;

    const res = await query(
      `UPDATE public.events
       SET title = COALESCE($1, title),
           date = COALESCE($2, date),
           category = COALESCE($3, category),
           description = COALESCE($4, description),
           budget = COALESCE($5, budget),
           target_contribution = COALESCE($6, target_contribution),
           total_collected = COALESCE($7, total_collected),
           total_expenses = COALESCE($8, total_expenses),
           status = COALESCE($9, status),
           surplus_transferred = COALESCE($10, surplus_transferred),
           surplus_amount = COALESCE($11, surplus_amount),
           updated_at = NOW()
       WHERE id = $12
       RETURNING *;`,
      [
        title,
        date,
        category,
        description,
        budget,
        target_contribution,
        total_collected,
        total_expenses,
        status,
        surplus_transferred,
        surplus_amount,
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
    await query('DELETE FROM public.events WHERE id = $1;', [id]);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
