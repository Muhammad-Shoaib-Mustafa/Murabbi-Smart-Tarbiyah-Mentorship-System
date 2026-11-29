const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    const mongoURI = process.env.MONGO_URI;

    if (!mongoURI) {
      throw new Error("MONGO_URI is missing in .env file");
    }

    const connection = await mongoose.connect(mongoURI);

    console.log("================================");
    console.log("MongoDB Connected Successfully");
    console.log("Host:", connection.connection.host);
    console.log("Database:", connection.connection.name);
    console.log("================================");

  } catch (error) {
    console.error("MongoDB Connection Error:", error.message);
    throw error;
  }
};

module.exports = connectDB;