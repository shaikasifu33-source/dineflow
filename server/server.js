import http from 'http';
import dotenv from 'dotenv';
import { Server } from 'socket.io';
import app from './app.js';
import connectDB from './config/db.js';
import { initializeSocketIO } from './sockets/socketHandler.js';
import { seedDatabase } from './utils/seed.js';
import { corsOriginValidator } from './config/cors.js';

dotenv.config();

const PORT = process.env.PORT || 5000;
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

connectDB()
  .then(async () => {
    // Ensure baseline categories, dishes, tables, and owner/staff accounts exist
    await seedDatabase();
    server.listen(PORT, () => {
      console.log(
        `DineFlow Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`
      );
    });
  })
  .catch((err) => {
    console.error(`Database connection failed: ${err.message}`);
    process.exit(1);
  });
