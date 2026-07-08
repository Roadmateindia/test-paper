require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');

const routes = require('./routes');
const groupRoutes = require('./routes/groups');
const studyLogRoutes = require('./routes/studyLogs');
const peerPaperRoutes = require('./routes/peerPapers');
const revisionRoutes = require('./routes/revision');
const notificationRoutes = require('./routes/notifications');
const chatRoutes = require('./routes/chat');
const disputeRoutes = require('./routes/disputes');
const notesRoutes = require('./routes/notes');
const requestsRoutes = require('./routes/requests');
const subscriptionRoutes = require('./routes/subscription');
const marketRoutes = require('./routes/market');
const walletRoutes = require('./routes/wallet');
const referralRoutes = require('./routes/referrals');
const { errorHandler, notFound } = require('./middleware/errorHandler');
const logger = require('./config/logger');

const app = express();

app.use(helmet());
app.use(compression());
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(morgan('combined', {
  stream: { write: (msg) => logger.info(msg.trim()) },
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.set('trust proxy', 1);

app.use('/api', routes);
app.use('/api/groups', groupRoutes);
app.use('/api/study-logs', studyLogRoutes);
app.use('/api/papers', peerPaperRoutes);
app.use('/api/revision', revisionRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/disputes', disputeRoutes);
app.use('/api/notes', notesRoutes);
app.use('/api/requests', requestsRoutes);
app.use('/api/subscription', subscriptionRoutes);
app.use('/api/market', marketRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/referrals', referralRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
