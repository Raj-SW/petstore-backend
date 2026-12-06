const mongoose = require('mongoose');
const logger = require('../utils/logger');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(
      process.env.MONGODB_URI,
      {
        useNewUrlParser: true,
        useUnifiedTopology: true,
        maxPoolSize: 10,
        minPoolSize: 2,
        // Atlas can take several seconds to answer a serverless cold start;
        // 5s was too tight and killed the instance mid-handshake.
        serverSelectionTimeoutMS: Number(process.env.MONGO_SERVER_SELECTION_TIMEOUT_MS) || 20000,
        socketTimeoutMS: 45000,
        retryWrites: true,
      },
    );

    logger.info(`MongoDB Connected: ${conn.connection.host}`);

    // Handle connection events
    mongoose.connection.on('error', (err) => {
      logger.error(`MongoDB connection error: ${err}`);
    });

    mongoose.connection.on('disconnected', () => {
      logger.warn('MongoDB disconnected');
    });

    // Handle process termination
    process.on('SIGINT', async () => {
      try {
        await mongoose.connection.close();
        logger.info('MongoDB connection closed through app termination');
        process.exit(0);
      } catch (err) {
        logger.error(`Error during MongoDB connection closure: ${err}`);
        process.exit(1);
      }
    });
  } catch (error) {
    logger.error(`Error: ${error.message}`);
    // On Vercel, exiting kills the function instance and every request
    // in flight; let the caller retry on the next request instead.
    if (process.env.VERCEL) throw error;
    process.exit(1);
  }
};

module.exports = connectDB;
