import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { hashPassword, signJwt, SESSION_COOKIE_NAME } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const { email, password, fullName, role } = await request.json();

    if (!email || !password || !fullName || !role) {
      return NextResponse.json(
        { success: false, error: 'All fields (email, password, fullName, role) are required' },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();

    // Check existing email
    const existing = await query('SELECT id FROM public.profiles WHERE LOWER(email) = $1 LIMIT 1;', [cleanEmail]);
    if (existing.rows.length > 0) {
      return NextResponse.json(
        { success: false, error: 'An account with this email address already exists.' },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const insertResult = await query(
      `INSERT INTO public.profiles (email, password_hash, full_name, role, phone, avatar_url)
       VALUES ($1, $2, $3, $4, '+94 77 123 4567', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100')
       RETURNING id, email, full_name, role, phone, avatar_url, created_at;`,
      [cleanEmail, passwordHash, fullName, role]
    );

    const newUser = insertResult.rows[0];

    const token = signJwt({
      id: newUser.id,
      email: newUser.email,
      role: newUser.role,
      full_name: newUser.full_name,
    });

    const response = NextResponse.json({
      success: true,
      user: newUser,
    });

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    });

    return response;
  } catch (error: any) {
    console.error('[POST /api/auth/signup Error]', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Error creating account' },
      { status: 500 }
    );
  }
}
