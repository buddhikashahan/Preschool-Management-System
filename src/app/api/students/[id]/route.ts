import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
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
      `UPDATE public.students
       SET name = COALESCE($1, name),
           birthday = COALESCE($2, birthday),
           gender = COALESCE($3, gender),
           classroom_id = $4,
           parent_name = COALESCE($5, parent_name),
           parent_phone = COALESCE($6, parent_phone),
           parent_nic = COALESCE($7, parent_nic),
           address = COALESCE($8, address),
           avatar = COALESCE($9, avatar),
           documents = COALESCE($10, documents),
           notes = COALESCE($11, notes),
           status = COALESCE($12, status),
           updated_at = NOW()
       WHERE id = $13
       RETURNING *;`,
      [
        name,
        birthday,
        gender,
        classroom_id || null,
        parent_name,
        parent_phone,
        parent_nic,
        address,
        avatar,
        documents ? JSON.stringify(documents) : null,
        notes,
        status,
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
    await query('DELETE FROM public.students WHERE id = $1;', [id]);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
