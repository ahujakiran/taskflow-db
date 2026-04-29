import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

let isDbReady = false;
const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 2000;

const wait = (ms) => new Promise((resolve) => {
  setTimeout(resolve, ms);
});

const connectDB = async (attempt = 1) => {
  try {
    mongoose.set('strictQuery', true);

    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
      maxPoolSize: 10,
      minPoolSize: 2,
      socketTimeoutMS: 30000
    });

    isDbReady = true;
    console.log(`MongoDB connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    isDbReady = false;
    console.error(`Database connection error on attempt ${attempt}: ${error.message}`);

    if (attempt < MAX_RETRIES) {
      console.log(`Retrying MongoDB connection in ${RETRY_DELAY_MS}ms...`);
      await wait(RETRY_DELAY_MS);
      return connectDB(attempt + 1);
    }

    console.error('MongoDB connection retries exhausted. Shutting down application.');
    process.exit(1);
  }
};

mongoose.connection.on('disconnected', () => {
  isDbReady = false;
  console.error('MongoDB disconnected');
});

mongoose.connection.on('connected', () => {
  isDbReady = true;
});

mongoose.connection.on('error', (error) => {
  isDbReady = false;
  console.error(`MongoDB runtime error: ${error.message}`);
});

export const dbStatus = () => isDbReady;
export default connectDB;
