
const mongoose = require("mongoose");
require("dotenv").config();

// Import your existing User model
const User = require("../src/models/User");

const MONGO_URI =
  process.env.MONGO_URI ||
  "mongodb://127.0.0.1:27017/murabbi";

async function seedDatabase() {
  try {
    await mongoose.connect(MONGO_URI);

    console.log("MongoDB connected!");

    // Check whether demo admin already exists
    const existingAdmin = await User.findOne({
      email: "admin.demo@murabbi.com"
    });

    if (existingAdmin) {
      console.log("Demo admin already exists. Skipping.");
    } else {
      console.log(
        "No demo admin found. Add one using your existing admin registration process."
      );
    }

    console.log("Database seed process completed!");

  } catch (error) {
    console.error("Seed error:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedDatabase();
