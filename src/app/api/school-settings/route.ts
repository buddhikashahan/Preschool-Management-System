import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET() {
  try {
    const res = await query('SELECT * FROM public.school_settings LIMIT 1;');
    if (res.rows.length === 0) {
      return NextResponse.json({
        success: true,
        data: {
          school_name: 'Prathibha Preschool & Care Center',
          address: 'No 123, High Level Road, Maharagama, Sri Lanka',
          phone: '+94 11 234 5678',
          email: 'info@prathibha.lk',
          principal_name: 'Mrs. Prathibha Wickramasinghe',
          registration_number: 'REG-2024-PMS-001',
        },
      });
    }
    return NextResponse.json({ success: true, data: res.rows[0] });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const { school_name, address, phone, email, principal_name, registration_number } = body;

    const existing = await query('SELECT id FROM public.school_settings LIMIT 1;');
    let res;

    if (existing.rows.length > 0) {
      res = await query(
        `UPDATE public.school_settings
         SET school_name = COALESCE($1, school_name),
             address = COALESCE($2, address),
             phone = COALESCE($3, phone),
             email = COALESCE($4, email),
             principal_name = COALESCE($5, principal_name),
             registration_number = COALESCE($6, registration_number),
             updated_at = NOW()
         WHERE id = $7
         RETURNING *;`,
        [school_name, address, phone, email, principal_name, registration_number, existing.rows[0].id]
      );
    } else {
      res = await query(
        `INSERT INTO public.school_settings (school_name, address, phone, email, principal_name, registration_number)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *;`,
        [
          school_name || 'Prathibha Preschool & Care Center',
          address || '',
          phone || '',
          email || '',
          principal_name || '',
          registration_number || '',
        ]
      );
    }

    return NextResponse.json({ success: true, data: res.rows[0] });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
