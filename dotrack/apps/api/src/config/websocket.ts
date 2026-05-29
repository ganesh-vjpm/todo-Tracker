import { WebSocketServer, WebSocket } from 'ws';
import type { Server } from 'http';

export const clients = new Map<string, WebSocket>();

export function initWebSocket(server: Server): void {
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws, req) => {
    const userId = new URL(req.url!, `http://localhost`).searchParams.get('userId');
    if (!userId) { ws.close(); return; }

    clients.set(userId, ws);
    console.log(`[WS] User ${userId} connected`);

    ws.on('close', () => {
      clients.delete(userId);
      console.log(`[WS] User ${userId} disconnected`);
    });
  });
}

export function broadcastToUser(userId: string, payload: object): void {
  const ws = clients.get(userId);
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}
