import { EventEmitter } from 'events';

class SSEHub extends EventEmitter {
  constructor() {
    super();
    this.setMaxListeners(500);
  }

  broadcastMessageEvent(event: { type: 'message_sent' | 'messages_read' | 'chat_deleted'; payload: any }) {
    this.emit('sse_message', event);
  }
}

// Global singleton instance for Next.js API routes
export const sseHub = (global as any).sseHub || new SSEHub();
if (process.env.NODE_ENV !== 'production') {
  (global as any).sseHub = sseHub;
}
