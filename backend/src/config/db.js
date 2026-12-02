/**
 * MongoDB Connection Configuration
 * Connects to MongoDB with retry logic and event listeners.
 */

const mongoose = require('mongoose');
require('colors');

const MAX_RETRIES = 5;
const RETRY_DELAY_MS = 5000;

/**
 * Connect to MongoDB with automatic retry.
 * @returns {Promise<void>}
 */
const connectDB = async () => {
  let retries = 0;

  while (retries < MAX_RETRIES) {
    try {
      const conn = await mongoose.connect(process.env.MONGODB_URI, {
        // Mongoose 7+ uses these defaults, but we set them explicitly for clarity
        autoIndex: true,
      });

      console.log(
        `MongoDB Connected: ${conn.connection.host}`.cyan.underline.bold
      );

      // Connection event listeners
      mongoose.connection.on('error', (err) => {
        console.error(`MongoDB connection error: ${err.message}`.red);
      });

      mongoose.connection.on('disconnected', () => {
        console.warn('MongoDB disconnected'.yellow);
      });

      return; // Success — exit the retry loop
    } catch (error) {
      retries += 1;
      console.error(
        `MongoDB connection attempt ${retries}/${MAX_RETRIES} failed: ${error.message}`
          .red
      );

      if (retries >= MAX_RETRIES) {
        console.error('Max retries reached. Exiting process.'.red.bold);
        process.exit(1);
      }

      console.log(
        `Retrying in ${RETRY_DELAY_MS / 1000} seconds...`.yellow
      );
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    }
  }
};

module.exports = { connectDB };
