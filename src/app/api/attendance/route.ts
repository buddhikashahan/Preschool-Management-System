import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const date = searchParams.get('date');
    const classId = searchParams.get('classId');

    let q = `
      SELECT 
        a.*,
        json_build_object(
          'id', s.id,
          'name', s.name,
          'birthday', s.birthday,
          'gender', s.gender,
          'parent_phone', s.parent_phone,
          'parent_nic', s.parent_nic,
          'avatar', s.avatar,
          'status', s.status,
          'classroom_id', s.classroom_id
        ) AS student
      FROM public.attendance a
      JOIN public.students s ON a.student_id = s.id
    `;

    const whereClauses: string[] = [];
    const params: any[] = [];

    if (date) {
      params.push(date);
      whereClauses.push(`a.date = $${params.length}`);
    }

    if (classId) {
      params.push(classId);
      whereClauses.push(`s.classroom_id = $${params.length}::uuid`);
    }

    if (whereClauses.length > 0) {
      q += ` WHERE ${whereClauses.join(' AND ')}`;
    }

    q += ` ORDER BY a.created_at DESC;`;

    const res = await query(q, params);
    return NextResponse.json({ success: true, data: res.rows });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { student_id, date, status, check_in_time, check_out_time, notes } = body;

    const formattedCheckIn =
      check_in_time || (status !== 'absent' ? new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : null);

    const res = await query(
      `INSERT INTO public.attendance (student_id, date, status, check_in_time, check_out_time, notes)
       VALUES ($1::uuid, $2, $3, $4, $5, $6)
       ON CONFLICT (student_id, date) DO UPDATE SET
         status = EXCLUDED.status,
         check_in_time = EXCLUDED.check_in_time,
         check_out_time = EXCLUDED.check_out_time,
         notes = EXCLUDED.notes,
         updated_at = NOW()
       RETURNING *;`,
      [student_id, date, status, formattedCheckIn, check_out_time || null, notes || null]
    );

    return NextResponse.json({ success: true, data: res.rows[0] });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
