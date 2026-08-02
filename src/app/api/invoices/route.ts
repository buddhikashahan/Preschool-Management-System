import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET() {
  try {
    const res = await query(`
      SELECT 
        i.*,
        json_build_object(
          'id', s.id,
          'name', s.name,
          'avatar', s.avatar
        ) AS student,
        json_build_object(
          'id', p.id,
          'full_name', p.full_name,
          'email', p.email,
          'phone', p.phone,
          'role', p.role
        ) AS parent
      FROM public.invoices i
      LEFT JOIN public.students s ON i.student_id = s.id
      LEFT JOIN public.profiles p ON i.parent_id = p.id
      ORDER BY i.created_at DESC;
    `);

    const invoices = res.rows.map((row) => ({
      ...row,
      student: row.student?.id ? row.student : null,
      parent: row.parent?.id ? row.parent : null,
    }));

    return NextResponse.json({ success: true, data: invoices });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { invoice_number, student_id, parent_id, title, amount, due_date, status } = body;

    const invNum = invoice_number || `INV-${Date.now().toString().slice(-6)}`;
    const res = await query(
      `INSERT INTO public.invoices (invoice_number, student_id, parent_id, title, amount, due_date, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *;`,
      [invNum, student_id || null, parent_id || null, title, amount || 0, due_date || null, status || 'pending']
    );

    return NextResponse.json({ success: true, data: res.rows[0] });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
