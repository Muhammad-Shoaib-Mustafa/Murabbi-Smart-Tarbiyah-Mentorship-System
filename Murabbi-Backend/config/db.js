const mongoose = require("mongoose");
const logger = require("../utils/logger");

const connectDB = async () => {
  const mongoURI = process.env.MONGO_URI;

  if (!mongoURI) {
    throw new Error("MONGO_URI is missing in .env file");
  }

  mongoose.set("strictQuery", true);

  const connection = await mongoose.connect(mongoURI, {
    serverSelectionTimeoutMS: Number(process.env.MONGO_TIMEOUT_MS || 10000),
    maxPoolSize: Number(process.env.MONGO_POOL_SIZE || 20),
  });

  mongoose.connection.on("disconnected", () => logger.warn("MongoDB disconnected"));
  mongoose.connection.on("reconnected", () => logger.info("MongoDB reconnected"));
  mongoose.connection.on("error", (error) => logger.error("MongoDB error", { error }));

  // Log the host and database only; the URI can contain credentials.
  logger.info("MongoDB connected", {
    host: connection.connection.host,
    database: connection.connection.name,
  });

  return connection;
};

module.exports = connectDB;
