const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const connStr = process.env.MONGODB_URI || process.env.MONGO_URI || process.env.DATABASE_URL;

    console.log("🔍 Checking Connection String...");
    if (!connStr) {
      console.error('❌ MONGODB_URI is still undefined!');
      console.error('Available keys:', Object.keys(process.env));
      process.exit(1);
    }

    await mongoose.connect(connStr);
    console.log('MongoDB Connected Successfully!');
  } catch (error) {
    console.error(' MongoDB Connection Error:', error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
