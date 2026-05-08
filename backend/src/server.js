require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const serverless = require("serverless-http");

const routes = require('./routes');
const { errorHandler, notFound } = require('./middleware/errorHandler');
const logger = require('./config/logger');

const app = express();
const PORT = process.env.PORT || 5000;

// Security & Performance middleware
app.use(helmet());

app.use(compression());

app.use(cors({
  origin: [
    process.env.WEB_URL || 'http://localhost:5173',
    process.env.MOBILE_URL || 'exp://localhost:19000',
    'http://localhost:3000',
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
}));

// Logging
app.use(morgan('combined', {
  stream: {
    write: (msg) => logger.info(msg.trim())
  },
}));

// Body parsing
app.use(express.json({ limit: '10mb' }));

app.use(express.urlencoded({
  extended: true
}));

// Trust proxy
app.set('trust proxy', 1);

// Root Route
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: '🚀 TestPrep API Running',
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString()
  });
});

// API Routes
app.use('/api', routes);

// 404 handler
app.use(notFound);

// Error handler
app.use(errorHandler);

// Local server ONLY for offline/local testing
if (process.env.IS_OFFLINE) {

  const server = app.listen(PORT, () => {

    logger.info(`🚀 TestPrep API server running on port ${PORT}`);

    logger.info(`📖 Environment: ${process.env.NODE_ENV}`);

  });

  // Graceful shutdown
  process.on('SIGTERM', () => {

    logger.info('SIGTERM received, shutting down gracefully...');

    server.close(() => {

      logger.info('Server closed');

      process.exit(0);

    });

  });

}

// Unhandled promise rejection
process.on('unhandledRejection', (reason, promise) => {

  logger.error('Unhandled Rejection:', reason);

});

// Lambda Export
module.exports.handler = serverless(app);