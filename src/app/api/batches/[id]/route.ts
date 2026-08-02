import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { name, start_date, end_date, status } = body;

    const normalizedStatus = status === 'finished' ? 'completed' : status;

    const res = await query(
      `UPDATE public.batches
       SET name = COALESCE($1, name),
           start_date = COALESCE($2, start_date),
           end_date = COALESCE($3, end_date),
           status = COALESCE($4, status),
           updated_at = NOW()
       WHERE id = $5
       RETURNING *;`,
      [name, start_date, end_date, normalizedStatus, id]
    );

    const updatedBatch = res.rows[0];

    // If batch status is updated, sync student status
    if (normalizedStatus === 'completed') {
      await query(
        `UPDATE public.students
         SET status = 'graduated', updated_at = NOW()
         WHERE classroom_id IN (
           SELECT id FROM public.classes WHERE batch_id = $1
         );`,
        [id]
      );

      await query(
        `INSERT INTO public.activity_logs (action, entity_type, entity_id, description)
         VALUES ($1, 'batch', $2, $3);`,
        [
          `Batch Marked Finished: ${updatedBatch?.name || id}`,
          id,
          `Batch "${updatedBatch?.name || id}" marked as completed. All linked students were graduated and archived.`,
        ]
      );
    } else if (normalizedStatus === 'active') {
      await query(
        `UPDATE public.students
         SET status = 'active', updated_at = NOW()
         WHERE classroom_id IN (
           SELECT id FROM public.classes WHERE batch_id = $1
         );`,
        [id]
      );
    }

    return NextResponse.json({ success: true, data: updatedBatch });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await query('DELETE FROM public.batches WHERE id = $1;', [id]);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
