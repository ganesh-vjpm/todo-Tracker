import 'dotenv/config';
import http from 'http';
import app from './app';
import { initWebSocket } from './config/websocket';
import { initScheduler } from './services/scheduler.service';

const PORT = process.env.PORT || 4000;

const server = http.createServer(app);

initWebSocket(server);
initScheduler();

server.listen(PORT, () => {
  console.log(`[API] DoTrack API running on port ${PORT}`);
});

export default server;
