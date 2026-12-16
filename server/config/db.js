import mongoose from 'mongoose';

/**
 * Establishes a connection to MongoDB Atlas (or local MongoDB in development) using Mongoose.
 * Accepts either MONGODB_URI or MONGO_URI from environment variables.
 */
const connectDB = async () => {
  const mongoUri =
    process.env.MONGODB_URI ||
    process.env.MONGO_URI ||
    (process.env.NODE_ENV === 'production'
      ? ''
      : 'mongodb://127.0.0.1:27017/dineflow');

  if (!mongoUri) {
    throw new Error(
      'MONGODB_URI (or MONGO_URI) environment variable is required in production.'
    );
  }

  const conn = await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 10000,
  });
  console.log(
    `MongoDB Connected: ${conn.connection.host} (Database: ${conn.connection.name})`
  );
  return conn;
};

export default connectDB;
