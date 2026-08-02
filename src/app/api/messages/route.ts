import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { sseHub } from '@/lib/sse-hub';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');

    let q = `
      SELECT 
        m.*,
        json_build_object(
          'id', s.id,
          'full_name', s.full_name,
          'email', s.email,
          'role', s.role,
          'avatar_url', s.avatar_url
        ) AS sender,
        json_build_object(
          'id', r.id,
          'full_name', r.full_name,
          'email', r.email,
          'role', r.role,
          'avatar_url', r.avatar_url
        ) AS receiver
      FROM public.messages m
      LEFT JOIN public.profiles s ON m.sender_id = s.id
      LEFT JOIN public.profiles r ON m.receiver_id = r.id
    `;

    const params: any[] = [];
    if (userId) {
      q += ` WHERE (m.sender_id = $1::uuid OR m.receiver_id = $1::uuid) AND NOT ($1::text = ANY(COALESCE(m.deleted_by_users, '{}')))`;
      params.push(userId);
    }

    q += ` ORDER BY m.created_at ASC;`;

    const res = await query(q, params);
    const messages = res.rows.map((row) => ({
      ...row,
      sender: row.sender?.id ? row.sender : null,
      receiver: row.receiver?.id ? row.receiver : null,
    }));

    return NextResponse.json({ success: true, data: messages });
  } catch (error: any) {
    console.error('[GET /api/messages Error]', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { sender_id, receiver_id, content } = body;

    const res = await query(
      `WITH new_msg AS (
         INSERT INTO public.messages (sender_id, receiver_id, content, is_read)
         VALUES ($1::uuid, $2::uuid, $3, false)
         RETURNING *
       )
       SELECT 
         m.*,
         json_build_object(
           'id', s.id,
           'full_name', s.full_name,
           'email', s.email,
           'role', s.role,
           'avatar_url', s.avatar_url
         ) AS sender,
         json_build_object(
           'id', r.id,
           'full_name', r.full_name,
           'email', r.email,
           'role', r.role,
           'avatar_url', r.avatar_url
         ) AS receiver
       FROM new_msg m
       LEFT JOIN public.profiles s ON m.sender_id = s.id
       LEFT JOIN public.profiles r ON m.receiver_id = r.id;`,
      [sender_id, receiver_id, content]
    );

    const row = res.rows[0];
    const msg = {
      ...row,
      sender: row?.sender?.id ? row.sender : null,
      receiver: row?.receiver?.id ? row.receiver : null,
    };

    // Broadcast real-time SSE message event to connected clients
    sseHub.broadcastMessageEvent({ type: 'message_sent', payload: msg });

    return NextResponse.json({ success: true, data: msg });
  } catch (error: any) {
    console.error('[POST /api/messages Error]', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const { currentUserId, contactId } = body;
    if (!currentUserId || !contactId) {
      return NextResponse.json({ success: false, error: 'currentUserId and contactId are required' }, { status: 400 });
    }

    await query(
      `UPDATE public.messages
       SET is_read = true, updated_at = NOW()
       WHERE receiver_id = $1::uuid AND sender_id = $2::uuid AND is_read = false;`,
      [currentUserId, contactId]
    );

    // Broadcast real-time SSE read receipt update event
    sseHub.broadcastMessageEvent({ type: 'messages_read', payload: { currentUserId, contactId } });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('[PATCH /api/messages Error]', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId') || searchParams.get('user1');
    const contactId = searchParams.get('contactId') || searchParams.get('user2');

    if (!userId || !contactId) {
      return NextResponse.json({ success: false, error: 'userId and contactId parameters are required' }, { status: 400 });
    }

    // Step 1: Soft delete chat thread for the user requesting delete
    await query(
      `UPDATE public.messages
       SET deleted_by_users = array_append(COALESCE(deleted_by_users, '{}'), $1::text)
       WHERE ((sender_id = $1::uuid AND receiver_id = $2::uuid) OR (sender_id = $2::uuid AND receiver_id = $1::uuid))
         AND NOT ($1::text = ANY(COALESCE(deleted_by_users, '{}')));`,
      [userId, contactId]
    );

    // Step 2: Permanently hard-delete messages from PostgreSQL if BOTH sides have deleted the chat thread
    await query(
      `DELETE FROM public.messages
       WHERE ((sender_id = $1::uuid AND receiver_id = $2::uuid) OR (sender_id = $2::uuid AND receiver_id = $1::uuid))
         AND sender_id::text = ANY(deleted_by_users)
         AND receiver_id::text = ANY(deleted_by_users);`,
      [userId, contactId]
    );

    // Broadcast real-time SSE chat deleted event for user
    sseHub.broadcastMessageEvent({ type: 'chat_deleted', payload: { userId, contactId } });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('[DELETE /api/messages Error]', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
