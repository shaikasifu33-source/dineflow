import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';
import authRoutes from './routes/authRoutes.js';
import menuRoutes from './routes/menuRoutes.js';
import tableRoutes from './routes/tableRoutes.js';
import reservationRoutes from './routes/reservationRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import kotRoutes from './routes/kotRoutes.js';
import billingRoutes from './routes/billingRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import waiterRequestRoutes from './routes/waiterRequestRoutes.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';
import { corsOriginValidator } from './config/cors.js';

const app = express();

// Trust reverse proxy headers (Render, Nginx, etc.) for accurate rate limiting & client IP
app.set('trust proxy', 1);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Security HTTP headers (allowing cross-origin images from /uploads)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// Rate limiting on API routes
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 600,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again later.',
  },
});
app.use('/api', apiLimiter);

// Cross-Origin Resource Sharing (CORS)
app.use(
  cors({
    origin: corsOriginValidator,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
    optionsSuccessStatus: 200,
  })
);

// Body parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded food images statically
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Welcome API Route
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Welcome to DineFlow – Smart Restaurant Management System API!',
  });
});

// Health Check Route
app.get('/api/health', (req, res) => {
  const dbStates = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  const state = dbStates[mongoose.connection.readyState] || 'unknown';
  const dbError = state === 'connected' ? null : req.app.get('dbError') || null;
  res.json({
    success: true,
    service: 'DineFlow Restaurant API',
    environment: process.env.NODE_ENV || 'development',
    database: state,
    ...(dbError ? { dbStatusDetail: dbError } : {}),
    timestamp: new Date().toISOString(),
  });
});

// Mount DineFlow REST API Routes
app.use('/api/auth', authRoutes);
app.use('/api', menuRoutes); // /api/categories, /api/menu
app.use('/api/tables', tableRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/kots', kotRoutes);
app.use('/api', billingRoutes); // /api/bills, /api/payments
app.use('/api/admin', adminRoutes);
app.use('/api/waiter-requests', waiterRequestRoutes);

// Error Handling Middlewares
app.use(notFound);
app.use(errorHandler);

export default app;
