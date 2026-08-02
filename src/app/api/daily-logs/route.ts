import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const date = searchParams.get('date');

    let q = `
      SELECT 
        dl.*,
        json_build_object(
          'id', s.id,
          'name', s.name,
          'avatar', s.avatar
        ) AS student
      FROM public.daily_logs dl
      JOIN public.students s ON dl.student_id = s.id
    `;

    const params: any[] = [];
    if (date) {
      q += ` WHERE dl.date = $1`;
      params.push(date);
    }

    q += ` ORDER BY dl.created_at DESC;`;

    const res = await query(q, params);
    const logs = res.rows.map((row) => ({
      ...row,
      activities: row.activities || [],
    }));

    return NextResponse.json({ success: true, data: logs });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { student_id, date, breakfast_status, lunch_status, mood, activities, notes } = body;

    const res = await query(
      `INSERT INTO public.daily_logs (student_id, date, breakfast_status, lunch_status, mood, activities, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (student_id, date) DO UPDATE SET
         breakfast_status = EXCLUDED.breakfast_status,
         lunch_status = EXCLUDED.lunch_status,
         mood = EXCLUDED.mood,
         activities = EXCLUDED.activities,
         notes = EXCLUDED.notes,
         updated_at = NOW()
       RETURNING *;`,
      [
        student_id,
        date,
        breakfast_status || null,
        lunch_status || null,
        mood || null,
        JSON.stringify(activities || []),
        notes || null,
      ]
    );

    return NextResponse.json({ success: true, data: res.rows[0] });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
