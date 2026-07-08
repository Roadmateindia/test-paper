'use strict';
const serverless = require('serverless-http');
const app = require('./app');
const { initDb } = require('./config/initDb');

let dbReady = false;

const wrappedHandler = serverless(app);

module.exports.handler = async (event, context) => {
  if (!dbReady) {
    await initDb();
    dbReady = true;
  }
  return wrappedHandler(event, context);
};
