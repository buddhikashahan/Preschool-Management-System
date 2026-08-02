import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET() {
  try {
    const res = await query(`
      SELECT 
        a.*,
        json_build_object(
          'id', p.id,
          'full_name', p.full_name,
          'email', p.email,
          'role', p.role,
          'avatar_url', p.avatar_url
        ) AS actor
      FROM public.activity_logs a
      LEFT JOIN public.profiles p ON a.actor_id = p.id
      ORDER BY a.created_at DESC;
    `);

    const logs = res.rows.map((row) => ({
      ...row,
      actor: row.actor?.id ? row.actor : null,
    }));

    return NextResponse.json({ success: true, data: logs });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { actor_id, action, entity_type, entity_id, description } = body;

    const res = await query(
      `INSERT INTO public.activity_logs (actor_id, action, entity_type, entity_id, description)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *;`,
      [actor_id || null, action, entity_type || null, entity_id || null, description]
    );

    return NextResponse.json({ success: true, data: res.rows[0] });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
