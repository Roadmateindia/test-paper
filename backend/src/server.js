require('dotenv').config();
const app = require('./app');
const logger = require('./config/logger');
const { initDb } = require('./config/initDb');

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, async () => {
  logger.info(`🚀 TestPrep API server running on port ${PORT}`);
  logger.info(`📖 Environment: ${process.env.NODE_ENV}`);
  try {
    await initDb();
  } catch (e) {
    logger.error('initDb failed:', e.message);
  }
});

process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully...');
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Rejection:', reason);
});

module.exports = app;
