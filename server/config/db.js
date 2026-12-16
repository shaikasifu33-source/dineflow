import mongoose from 'mongoose';

/**
 * Establishes a connection to MongoDB using Mongoose.
 * Uses MONGO_URI from environment variables or defaults to local DineFlow DB.
 */
const connectDB = async () => {
  try {
    const mongoUri =
      process.env.MONGO_URI ||
      (process.env.NODE_ENV === 'production'
        ? ''
        : 'mongodb://127.0.0.1:27017/dineflow');

    if (!mongoUri) {
      throw new Error(
        'MONGO_URI environment variable is required in production.'
      );
    }

    const conn = await mongoose.connect(mongoUri);
    console.log(`MongoDB Connected: ${conn.connection.host} (Database: ${conn.connection.name})`);
    return conn;
  } catch (error) {
    console.error(`Error connecting to MongoDB: ${error.message}`);
    process.exit(1);
  }
};

export default connectDB;
