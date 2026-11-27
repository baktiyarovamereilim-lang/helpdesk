import http from 'http';
import { Server } from 'socket.io';
import { createApp } from './app.js';
import { ENV } from './config/env.js';
import { initializeSockets } from './sockets/chat.handler.js';
import { checkDatabaseConnection } from './config/db.js';

async function bootstrap() {
  const app = createApp();
  const server = http.createServer(app);

  // Initialize Socket.IO with CORS
  const io = new Server(server, {
    cors: {
      origin: [ENV.FRONTEND_URL, 'http://localhost:5173', 'http://127.0.0.1:5173'],
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  initializeSockets(io);

  server.listen(ENV.PORT, async () => {
    console.log(`\n======================================================`);
    console.log(`🚀 ALIAS DESK Backend is running on port ${ENV.PORT}`);
    console.log(`📡 API URL: http://localhost:${ENV.PORT}/api`);
    console.log(`⚡ WebSocket Server initialized`);
    console.log(`======================================================`);

    const dbStatus = await checkDatabaseConnection();
    if (dbStatus) {
      console.log(`✅ PostgreSQL database connection established.`);
    } else {
      console.log(`⚠️  PostgreSQL connection pending. Ensure DATABASE_URL is configured in .env`);
    }
  });
}

bootstrap().catch(err => {
  console.error('Fatal bootstrap error:', err);
  process.exit(1);
});
