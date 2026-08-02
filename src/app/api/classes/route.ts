import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET() {
  try {
    const res = await query(`
      SELECT 
        c.*,
        json_build_object(
          'id', p.id,
          'full_name', p.full_name,
          'email', p.email,
          'phone', p.phone,
          'role', p.role,
          'avatar_url', p.avatar_url
        ) AS teacher,
        json_build_object(
          'id', b.id,
          'name', b.name,
          'start_date', b.start_date,
          'end_date', b.end_date,
          'status', b.status
        ) AS batch
      FROM public.classes c
      LEFT JOIN public.profiles p ON c.teacher_id = p.id
      LEFT JOIN public.batches b ON c.batch_id = b.id
      ORDER BY c.created_at DESC;
    `);
    
    // Clean teacher / batch if id is null
    const classes = res.rows.map((row) => ({
      ...row,
      teacher: row.teacher?.id ? row.teacher : null,
      batch: row.batch?.id ? row.batch : null,
    }));

    return NextResponse.json({ success: true, data: classes });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { name, location, max_capacity, teacher_id, batch_id } = body;
    const res = await query(
      `INSERT INTO public.classes (name, location, max_capacity, teacher_id, batch_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *;`,
      [name, location || 'Building A', max_capacity || 20, teacher_id || null, batch_id || null]
    );
    return NextResponse.json({ success: true, data: res.rows[0] });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
