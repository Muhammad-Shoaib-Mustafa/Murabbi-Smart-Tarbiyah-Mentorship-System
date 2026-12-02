
const mongoose = require("mongoose");
require("dotenv").config();

// Import all Murabbi database models
const User = require("../models/User");
const CommunityProgram = require("../models/CommunityProgram");
const Event = require("../models/Event");
const Goal = require("../models/Goal");
const MentorSession = require("../models/MentorSession");
const Notification = require("../models/Notification");
const NotificationPreference = require("../models/NotificationPreference");
const Participation = require("../models/Participation");
const PushSubscription = require("../models/PushSubscription");
const SessionRecording = require("../models/SessionRecording");
const VolunteerRegistration = require("../models/VolunteerRegistration");
const CounselingRequest = require("../models/CounselingRequest");
const RiskSignal = require("../models/RiskSignal");

const MONGO_URI =
  process.env.MONGO_URI ||
  "mongodb://127.0.0.1:27017/murabbi";

// Register all project models
const models = [
  User,
  CommunityProgram,
  Event,
  Goal,
  MentorSession,
  Notification,
  NotificationPreference,
  Participation,
  PushSubscription,
  SessionRecording,
  VolunteerRegistration,
  CounselingRequest,
  RiskSignal
];

async function setupDatabase() {
  try {
    console.log("\n================================");
    console.log("MURABBI DATABASE SETUP");
    console.log("================================");

    await mongoose.connect(MONGO_URI);

    const db = mongoose.connection.db;

    console.log("\nMongoDB connected successfully!");
    console.log("Database:", db.databaseName);

    // Get all required collections
    const collectionNames = [
      ...new Set([
        ...models.map(model => model.collection.collectionName),
        "records"
      ])
    ];

    console.log("\nChecking collections...\n");

    for (const name of collectionNames) {
      const exists = await db
        .listCollections({ name })
        .hasNext();

      if (!exists) {
        await db.createCollection(name);
        console.log(`Created collection: ${name}`);
      } else {
        console.log(`Already exists: ${name}`);
      }
    }

    // Create indexes defined in Mongoose schemas
    console.log("\nChecking database indexes...\n");

    for (const model of models) {
      await model.createIndexes();

      console.log(
        `Indexes created/verified: ${model.collection.collectionName}`
      );
    }

    console.log("\n================================");
    console.log("MURABBI DATABASE SETUP COMPLETED");
    console.log("Total model collections:", models.length);
    console.log("Additional collections: 1");
    console.log("Total collections:", collectionNames.length);
    console.log("================================\n");

  } catch (error) {
    console.error("\nDATABASE SETUP FAILED!");
    console.error(error);

    process.exitCode = 1;

  } finally {
    await mongoose.disconnect();
    console.log("MongoDB connection closed.");
  }
}

setupDatabase();
