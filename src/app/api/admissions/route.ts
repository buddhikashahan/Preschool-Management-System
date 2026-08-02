import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET() {
  try {
    const res = await query('SELECT * FROM public.admissions ORDER BY created_at DESC;');
    return NextResponse.json({ success: true, data: res.rows });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      child_name,
      child_birthday,
      parent_name,
      parent_email,
      parent_phone,
      program_interested,
      status,
      notes,
    } = body;

    const res = await query(
      `INSERT INTO public.admissions (child_name, child_birthday, parent_name, parent_email, parent_phone, program_interested, status, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *;`,
      [
        child_name,
        child_birthday || null,
        parent_name,
        parent_email || null,
        parent_phone,
        program_interested || null,
        status || 'pending',
        notes || null,
      ]
    );

    return NextResponse.json({ success: true, data: res.rows[0] });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
