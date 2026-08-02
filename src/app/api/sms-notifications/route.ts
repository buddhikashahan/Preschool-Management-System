import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function GET() {
  try {
    const res = await query('SELECT * FROM public.sms_notifications ORDER BY created_at DESC;');
    return NextResponse.json({ success: true, data: res.rows });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { recipient_group, message, sent_count, status } = body;

    const res = await query(
      `INSERT INTO public.sms_notifications (recipient_group, message, sent_count, status)
       VALUES ($1, $2, $3, $4)
       RETURNING *;`,
      [recipient_group, message, sent_count || 1, status || 'delivered']
    );

    return NextResponse.json({ success: true, data: res.rows[0] });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
