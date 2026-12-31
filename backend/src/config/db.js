import mongoose from 'mongoose';

export const connectDB = async () => {
  if (process.env.NODE_ENV === 'production' && !process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI environment variable is required in production (e.g. a MongoDB Atlas connection string).');
  }
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/samasya_setu';
  try {
    const conn = await mongoose.connect(uri);
    console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (error) {
    console.error('MongoDB connection failed:', error.message);
    throw error;
  }
};
