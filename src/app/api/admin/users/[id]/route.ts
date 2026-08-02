import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const {
      email,
      full_name,
      role,
      phone,
      avatar_url,
      nic_no,
      address,
      title,
      language_preference,
    } = body;

    const fields: string[] = [];
    const values: any[] = [];
    let paramIdx = 1;

    if (email !== undefined) { fields.push(`email = $${paramIdx++}`); values.push(email.trim().toLowerCase()); }
    if (full_name !== undefined) { fields.push(`full_name = $${paramIdx++}`); values.push(full_name); }
    if (role !== undefined) { fields.push(`role = $${paramIdx++}`); values.push(role); }
    if (phone !== undefined) { fields.push(`phone = $${paramIdx++}`); values.push(phone); }
    if (avatar_url !== undefined) { fields.push(`avatar_url = $${paramIdx++}`); values.push(avatar_url); }
    if (nic_no !== undefined) { fields.push(`nic_no = $${paramIdx++}`); values.push(nic_no); }
    if (address !== undefined) { fields.push(`address = $${paramIdx++}`); values.push(address); }
    if (title !== undefined) { fields.push(`title = $${paramIdx++}`); values.push(title); }
    if (language_preference !== undefined) { fields.push(`language_preference = $${paramIdx++}`); values.push(language_preference); }

    fields.push(`updated_at = NOW()`);
    values.push(id);

    const q = `UPDATE public.profiles SET ${fields.join(', ')} WHERE id = $${paramIdx} RETURNING id, email, full_name, role, phone, avatar_url, title, nic_no, address, language_preference, created_at, updated_at;`;

    const res = await query(q, values);
    if (res.rows.length === 0) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, profile: res.rows[0] });
  } catch (err: any) {
    console.error('[API PUT /api/admin/users/[id]] exception:', err);
    return NextResponse.json({ error: err?.message || 'Server error updating user' }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await query('DELETE FROM public.profiles WHERE id = $1;', [id]);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('[API DELETE /api/admin/users/[id]] exception:', err);
    return NextResponse.json({ error: err?.message || 'Server error deleting user' }, { status: 500 });
  }
}
