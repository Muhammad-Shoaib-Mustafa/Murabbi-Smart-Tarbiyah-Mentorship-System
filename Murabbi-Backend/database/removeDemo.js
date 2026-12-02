// Deletes the demo accounts created by `npm run db:seed`, together with
// their goals, sessions, counseling requests, alerts, chats and notifications.
// Run it before opening a server to real users:
//
//   npm run db:remove-demo
//
// Real accounts are not touched: only emails ending in .demo@murabbi.com match.

const mongoose = require("mongoose");
require("dotenv").config();

const User = require("../models/User");
const { removeUserAndLinkedRecords } = require("../services/userCleanup");

const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/murabbi";

async function removeDemoAccounts() {
  try {
    await mongoose.connect(MONGO_URI);
    const demo = await User.find({ email: /\.demo@murabbi\.com$/i }).select("_id email role");

    if (!demo.length) {
      console.log("No demo accounts found.");
      return;
    }

    for (const user of demo) {
      await removeUserAndLinkedRecords(user._id);
      console.log(`  removed  ${user.email} (${user.role})`);
    }

    const ChatMessage = require("../models/ChatMessage");
    const RiskSignal = require("../models/RiskSignal");
    const ids = demo.map((user) => user._id);
    await ChatMessage.deleteMany({ user: { $in: ids } });
    await RiskSignal.deleteMany({ student: { $in: ids } });

    console.log(`Removed ${demo.length} demo account(s).`);
  } catch (error) {
    console.error("Removing demo accounts failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

removeDemoAccounts();
