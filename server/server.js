import http from 'http';
import dotenv from 'dotenv';
import { Server } from 'socket.io';
import app from './app.js';
import connectDB from './config/db.js';
import { initializeSocketIO } from './sockets/socketHandler.js';
import { seedDatabase } from './utils/seed.js';
import { corsOriginValidator } from './config/cors.js';

dotenv.config();

const PORT = Number(process.env.PORT) || 5000;
const HOST = '0.0.0.0';
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: corsOriginValidator,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    credentials: true,
  },
});

app.set('io', io);
initializeSocketIO(io);

// Bind immediately to 0.0.0.0:PORT so Render port detection succeeds without waiting on Atlas seeding
server.listen(PORT, HOST, () => {
  console.log(
    `DineFlow Server listening on http://${HOST}:${PORT} (${process.env.NODE_ENV || 'development'} mode)`
  );
});

server.on('error', (err) => {
  console.error(`Server startup error: ${err.message}`);
  process.exit(1);
});

const sanitizeDbError = (err) => {
  const msg = String(err?.message || 'Unknown database error');
  return msg.replace(/mongodb(\+srv)?:\/\/[^\s]+/gi, '[REDACTED_URI]');
};

const bootstrapDatabase = async () => {
  try {
    await connectDB();
    app.set('dbError', null);
    await seedDatabase();
  } catch (err) {
    const safeMsg = sanitizeDbError(err);
    app.set('dbError', safeMsg);
    console.error(`Database connection/seed error: ${safeMsg}`);
    if (process.env.NODE_ENV === 'production') {
      // Retry transient Atlas network errors every 15s instead of crashing the HTTP health endpoint
      setTimeout(bootstrapDatabase, 15000);
    }
  }
};

bootstrapDatabase();
