import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { hashPassword } from '@/lib/auth';

export async function GET() {
  try {
    const res = await query('SELECT id, email, full_name, role, phone, avatar_url, title, nic_no, epf_etf_no, qualifications, address, language_preference, created_at, updated_at FROM public.profiles ORDER BY created_at DESC;');
    return NextResponse.json({ success: true, users: res.rows });
  } catch (err: any) {
    console.error('[API /api/admin/users GET] error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      email,
      password,
      full_name,
      role,
      phone,
      avatar_url,
      nic_no,
      address,
      title,
      language_preference,
    } = body;

    if (!email || !full_name || !role) {
      return NextResponse.json({ error: 'Missing required user fields (email, full_name, role).' }, { status: 400 });
    }

    const cleanEmail = email.trim().toLowerCase();
    const passHash = await hashPassword(password || 'Password123!');

    const res = await query(
      `INSERT INTO public.profiles (
        email, password_hash, full_name, role, phone, avatar_url, nic_no, address, title, language_preference
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      ON CONFLICT (email) DO UPDATE SET
        password_hash = EXCLUDED.password_hash,
        full_name = EXCLUDED.full_name,
        role = EXCLUDED.role,
        phone = EXCLUDED.phone,
        avatar_url = EXCLUDED.avatar_url,
        nic_no = EXCLUDED.nic_no,
        address = EXCLUDED.address,
        title = EXCLUDED.title,
        language_preference = EXCLUDED.language_preference,
        updated_at = NOW()
      RETURNING id, email, full_name, role, phone, avatar_url, title, nic_no, address, language_preference, created_at;`,
      [
        cleanEmail,
        passHash,
        full_name,
        role,
        phone || '',
        avatar_url || '',
        nic_no || null,
        address || null,
        title || null,
        language_preference || 'English',
      ]
    );

    return NextResponse.json({ success: true, profile: res.rows[0] });
  } catch (err: any) {
    console.error('[API /api/admin/users POST] exception:', err);
    return NextResponse.json(
      { error: err?.message || 'Server error creating user' },
      { status: 500 }
    );
  }
}
