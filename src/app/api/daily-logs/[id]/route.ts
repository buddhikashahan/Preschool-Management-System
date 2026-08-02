import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { breakfast_status, lunch_status, mood, activities, notes } = body;

    const res = await query(
      `UPDATE public.daily_logs
       SET breakfast_status = COALESCE($1, breakfast_status),
           lunch_status = COALESCE($2, lunch_status),
           mood = COALESCE($3, mood),
           activities = COALESCE($4, activities),
           notes = COALESCE($5, notes),
           updated_at = NOW()
       WHERE id = $6
       RETURNING *;`,
      [
        breakfast_status,
        lunch_status,
        mood,
        activities ? JSON.stringify(activities) : null,
        notes,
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
    await query('DELETE FROM public.daily_logs WHERE id = $1;', [id]);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
