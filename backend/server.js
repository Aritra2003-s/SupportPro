/**
 * SupportPro Backend - Entry Point
 * Loads environment, connects to MongoDB, initializes Socket.IO, and starts the HTTP server.
 */

require('dotenv').config();
require('colors');

const http = require('http');
const app = require('./app');
const { connectDB } = require('./src/config/db');
const { initializeSocket } = require('./src/config/socket');
const { startSlaChecker } = require('./src/jobs/slaChecker');

const PORT = process.env.PORT || 5000;

// Create HTTP server
const server = http.createServer(app);

// Initialize Socket.IO
initializeSocket(server);

// Connect to MongoDB and start server
const startServer = async () => {
  try {
    await connectDB();
    startSlaChecker();

    server.listen(PORT, () => {
      console.log(
        `Server running in ${process.env.NODE_ENV} mode on port ${PORT}`.yellow
          .bold
      );
    });
  } catch (error) {
    console.error(`Failed to start server: ${error.message}`.red.bold);
    process.exit(1);
  }
};

startServer();

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error(`Unhandled Rejection: ${err.message}`.red);
  server.close(() => process.exit(1));
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  console.error(`Uncaught Exception: ${err.message}`.red);
  server.close(() => process.exit(1));
});
