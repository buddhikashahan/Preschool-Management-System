import { sseHub } from '@/lib/sse-hub';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const userId = searchParams.get('userId');

  if (!userId) {
    return new Response('userId is required', { status: 400 });
  }

  const stream = new ReadableStream({
    start(controller) {
      const encoder = new TextEncoder();

      // Initial ping / connection message
      controller.enqueue(encoder.encode(`: connected\n\n`));

      const onMessageEvent = (event: { type: string; payload: any }) => {
        try {
          // Send event if relevant to this userId or broadcast
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
        } catch (err) {
          // ignore closed stream errors
        }
      };

      sseHub.on('sse_message', onMessageEvent);

      req.signal.addEventListener('abort', () => {
        sseHub.off('sse_message', onMessageEvent);
        try {
          controller.close();
        } catch (err) {}
      });
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
    },
  });
}
