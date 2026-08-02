import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const includeGraduated = searchParams.get('includeGraduated') === 'true';
    const batchId = searchParams.get('batchId') || searchParams.get('batch_id');
    const classId = searchParams.get('classId') || searchParams.get('class_id');

    let sql = `
      SELECT 
        s.*,
        json_build_object(
          'id', c.id,
          'name', c.name,
          'location', c.location,
          'max_capacity', c.max_capacity,
          'enrolled_count', c.enrolled_count,
          'batch_id', c.batch_id,
          'batch', CASE WHEN b.id IS NOT NULL THEN json_build_object(
            'id', b.id,
            'name', b.name,
            'start_date', b.start_date,
            'end_date', b.end_date,
            'status', b.status
          ) ELSE NULL END
        ) AS classroom
      FROM public.students s
      LEFT JOIN public.classes c ON s.classroom_id = c.id
      LEFT JOIN public.batches b ON c.batch_id = b.id
      WHERE 1=1
    `;
    const params: any[] = [];

    // If specific batchId is selected, show all students in that batch (even if completed)
    if (batchId) {
      params.push(batchId);
      sql += ` AND c.batch_id = $${params.length}::uuid`;
    } else if (!includeGraduated) {
      // By default (All Batches - Active), show students belonging to active batches or classrooms without batch
      sql += ` AND (b.status IS NULL OR b.status = 'active') AND s.status != 'inactive'`;
    }

    if (classId) {
      params.push(classId);
      sql += ` AND s.classroom_id = $${params.length}::uuid`;
    }

    sql += ` ORDER BY s.created_at DESC;`;

    const res = await query(sql, params);

    const students = res.rows.map((row) => ({
      ...row,
      classroom: row.classroom?.id ? row.classroom : null,
      documents: row.documents || [],
    }));

    return NextResponse.json({ success: true, data: students });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      name,
      birthday,
      gender,
      classroom_id,
      parent_name,
      parent_phone,
      parent_nic,
      address,
      avatar,
      documents,
      notes,
      status,
    } = body;

    const res = await query(
      `INSERT INTO public.students (
        name, birthday, gender, classroom_id, parent_name, parent_phone, parent_nic, address, avatar, documents, notes, status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      RETURNING *;`,
      [
        name,
        birthday || null,
        gender || null,
        classroom_id || null,
        parent_name || null,
        parent_phone || null,
        parent_nic || null,
        address || null,
        avatar || null,
        JSON.stringify(documents || []),
        notes || null,
        status || 'active',
      ]
    );

    if (classroom_id) {
      await query(
        `UPDATE public.classes SET enrolled_count = (SELECT COUNT(*) FROM public.students WHERE classroom_id = $1) WHERE id = $1;`,
        [classroom_id]
      );
    }

    return NextResponse.json({ success: true, data: res.rows[0] });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
