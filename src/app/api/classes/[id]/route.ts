import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { name, location, max_capacity, enrolled_count, teacher_id, batch_id } = body;
    const res = await query(
      `UPDATE public.classes
       SET name = COALESCE($1, name),
           location = COALESCE($2, location),
           max_capacity = COALESCE($3, max_capacity),
           enrolled_count = COALESCE($4, enrolled_count),
           teacher_id = $5,
           batch_id = $6,
           updated_at = NOW()
       WHERE id = $7
       RETURNING *;`,
      [name, location, max_capacity, enrolled_count, teacher_id || null, batch_id || null, id]
    );
    return NextResponse.json({ success: true, data: res.rows[0] });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await query('DELETE FROM public.classes WHERE id = $1;', [id]);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
