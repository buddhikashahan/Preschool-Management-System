import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { title, category, content, target_audience, target_batch_id, target_class_id } = body;

    const res = await query(
      `UPDATE public.announcements
       SET title = COALESCE($1, title),
           category = $2,
           content = COALESCE($3, content),
           target_audience = COALESCE($4, target_audience),
           target_batch_id = $5,
           target_class_id = $6,
           updated_at = NOW()
       WHERE id = $7
       RETURNING *;`,
      [title, category || null, content, target_audience, target_batch_id || null, target_class_id || null, id]
    );

    return NextResponse.json({ success: true, data: res.rows[0] });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await query('DELETE FROM public.announcements WHERE id = $1;', [id]);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
