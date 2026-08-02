import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { hashPassword } from '@/lib/auth';

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { password } = body;

    if (!password || password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters.' },
        { status: 400 }
      );
    }

    const passHash = await hashPassword(password);
    const result = await query(
      'UPDATE public.profiles SET password_hash = $1, updated_at = NOW() WHERE id = $2 RETURNING id;',
      [passHash, id]
    );

    if (result.rows.length === 0) {
      return NextResponse.json({ error: 'User profile not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: 'Password updated successfully' });
  } catch (err: any) {
    console.error('[API PATCH /[id]/password] exception:', err);
    return NextResponse.json(
      { error: err?.message || 'Server error resetting password' },
      { status: 500 }
    );
  }
}
