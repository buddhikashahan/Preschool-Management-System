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
          'role', p.role,
          'avatar_url', p.avatar_url
        ) AS author,
        json_build_object(
          'id', b.id,
          'name', b.name
        ) AS target_batch,
        json_build_object(
          'id', c.id,
          'name', c.name,
          'location', c.location
        ) AS target_class
      FROM public.announcements a
      LEFT JOIN public.profiles p ON a.author_id = p.id
      LEFT JOIN public.batches b ON a.target_batch_id = b.id
      LEFT JOIN public.classes c ON a.target_class_id = c.id
      ORDER BY a.created_at DESC;
    `);

    const list = res.rows.map((row) => ({
      ...row,
      author: row.author?.id ? row.author : null,
      target_batch: row.target_batch?.id ? row.target_batch : null,
      target_class: row.target_class?.id ? row.target_class : null,
    }));

    return NextResponse.json({ success: true, data: list });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { title, category, content, target_audience, target_batch_id, target_class_id, author_id } = body;

    const res = await query(
      `INSERT INTO public.announcements (title, category, content, target_audience, target_batch_id, target_class_id, author_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *;`,
      [
        title,
        category || null,
        content,
        target_audience || 'all',
        target_batch_id || null,
        target_class_id || null,
        author_id || null,
      ]
    );

    return NextResponse.json({ success: true, data: res.rows[0] });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
