// Minimal, safer Express/Mongo startup with basic security, logging and graceful shutdown.

require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');

// Common routes
const authRoutes = require('./routes/auth');

// Admin routes
const adminUserRoutes = require('./routes/admin/users');
const adminSettingsRoutes = require('./routes/admin/settings');
const adminStatsRoutes = require('./routes/admin/stats');
const adminDocumentRoutes = require('./routes/admin/documents');

// Employee routes
const employeeDocumentRoutes = require('./routes/employee/documents');
const employeeStatsRoutes = require('./routes/employee/stats');
const employeeProfileRoutes = require('./routes/employee/profile');

const PORT = process.env.PORT || 4000;
const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  console.error('Missing required environment variable: MONGO_URI');
  process.exit(1);
}

const app = express();

// Basic security & performance middleware
// Configure helmet to allow cross-origin image loading
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "http://localhost:*", "https://localhost:*"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
    }
  }
}));
app.use(compression());

// Logging (skip in tests / CI if desired)
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// Rate limiter (tweak limits for your needs)
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200, // limit each IP to 200 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', apiLimiter);

// CORS - in production, set allowed origins explicitly
const allowedOrigins = process.env.CORS_ORIGIN 
  ? process.env.CORS_ORIGIN.split(',').map(origin => origin.trim())
  : ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175', 'http://localhost:5176', 'http://localhost:3000'];

const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.indexOf(origin) !== -1 || process.env.NODE_ENV === 'development') {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  optionsSuccessStatus: 200,
};
app.use(cors(corsOptions));

// Body parser with size limit
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// Data sanitization against NoSQL injection
// TEMPORARY FIX: Manual sanitization due to Express 5 compatibility issue
// Remove only $ characters which are used in NoSQL injection attacks
app.use((req, res, next) => {
  const sanitize = (obj) => {
    if (obj && typeof obj === 'object') {
      Object.keys(obj).forEach(key => {
        // Remove keys that start with $ (MongoDB operators)
        if (key.startsWith('$')) {
          delete obj[key];
        } else if (typeof obj[key] === 'object') {
          sanitize(obj[key]);
        }
      });
    }
    return obj;
  };

  if (req.body) sanitize(req.body);
  if (req.query) sanitize(req.query);
  if (req.params) sanitize(req.params);
  
  next();
});

// Serve uploads (ensure this directory and uploaded filenames are validated elsewhere)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Mount API routes
// Common routes
app.use('/api/auth', authRoutes);

// Admin routes (protected by adminOnly middleware within routes)
app.use('/api/admin/users', adminUserRoutes);
app.use('/api/admin/settings', adminSettingsRoutes);
app.use('/api/admin/stats', adminStatsRoutes);
app.use('/api/admin/documents', adminDocumentRoutes);

// Employee routes (protected by employeeOnly middleware within routes)
app.use('/api/employee/documents', employeeDocumentRoutes);
app.use('/api/employee/stats', employeeStatsRoutes);
app.use('/api/employee/profile', employeeProfileRoutes);

// Basic health check
app.get('/health', (req, res) => res.json({ status: 'ok' }));

// Centralized error handler (simple example)
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(err.status || 500).json({ message: err.message || 'Internal Server Error' });
});

let server;

async function start() {
  try {
    // Remove deprecated options - they have no effect in MongoDB Driver v4.0.0+
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB');

    server = app.listen(PORT, () => {
      console.log(`Server listening on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();

// Graceful shutdown
function shutdown(signal) {
  console.log(`Received ${signal}. Closing server and MongoDB connection...`);
  if (server) {
    server.close(() => {
      mongoose.connection.close(false, () => {
        console.log('Mongo connection closed. Exiting process.');
        process.exit(0);
      });
    });
  } else {
    process.exit(0);
  }
}

// process.on('SIGINT', () => shutdown('SIGINT'));
// process.on('SIGTERM', () => shutdown('SIGTERM'));

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Rejection:', reason);
});
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
  // optionally shutdown or let the process crash so a process manager restarts it
});
