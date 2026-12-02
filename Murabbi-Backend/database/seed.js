// Creates a small set of verified demo accounts and sample records so the
// portals can be explored right after setup. Safe to run more than once:
// existing demo accounts are left untouched.
//
//   npm run db:seed
//
// All demo accounts use the password from SEED_PASSWORD (default Murabbi@123).

const mongoose = require("mongoose");
require("dotenv").config();

const User = require("../models/User");
const Goal = require("../models/Goal");
const MentorSession = require("../models/MentorSession");
const CounselingRequest = require("../models/CounselingRequest");
const CommunityProgram = require("../models/CommunityProgram");

const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/murabbi";
const PASSWORD = process.env.SEED_PASSWORD || "Murabbi@123";
const DAY = 24 * 60 * 60 * 1000;

const ACCOUNTS = [
  { key: "admin", fullName: "Demo Administrator", email: "admin.demo@murabbi.com", role: "admin", department: "Administration" },
  { key: "coordinator", fullName: "Demo Coordinator", email: "coordinator.demo@murabbi.com", role: "coordinator", department: "Student Affairs" },
  {
    key: "mentor1", fullName: "Dr. Ayesha Khan", email: "mentor.demo@murabbi.com", role: "mentor", department: "Computer Science",
    bio: "Assistant professor who mentors students on study habits, career planning and character building.",
    categories: ["career", "islamic", "emotional"], officeHours: "Mon and Wed, 2 to 4 PM"
  },
  {
    key: "mentor2", fullName: "Mr. Bilal Ahmed", email: "mentor2.demo@murabbi.com", role: "mentor", department: "Software Engineering",
    bio: "Industry mentor focusing on projects, internships and leadership.",
    categories: ["career", "wellbeing"], officeHours: "Tue and Thu, 11 AM to 1 PM"
  },
  { key: "student1", fullName: "Fatima Ali", email: "student.demo@murabbi.com", role: "mentee", department: "Computer Science", semester: "5th Semester", rollNo: "CS-2101", mentor: "mentor1" },
  { key: "student2", fullName: "Hamza Raza", email: "student2.demo@murabbi.com", role: "mentee", department: "Computer Science", semester: "3rd Semester", rollNo: "CS-2302", mentor: "mentor1" },
  { key: "student3", fullName: "Zainab Noor", email: "student3.demo@murabbi.com", role: "mentee", department: "Software Engineering", semester: "7th Semester", rollNo: "SE-1905", mentor: "mentor2" },
];

async function upsertAccount(account, byKey) {
  const existing = await User.findOne({ email: account.email });
  if (existing) {
    console.log(`  exists   ${account.email}`);
    return existing;
  }

  const { key, mentor, ...fields } = account;
  const user = await User.create({
    ...fields,
    password: PASSWORD,
    isActive: true,
    isEmailVerified: true,
    assignedMentor: mentor ? byKey[mentor]._id : null,
  });
  console.log(`  created  ${account.email} (${account.role})`);
  return user;
}

async function seedDatabase() {
  // Demo accounts share a known password, so they never belong in production.
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_DEMO_SEED !== "true") {
    console.error("Refusing to seed demo accounts with NODE_ENV=production. Set ALLOW_DEMO_SEED=true only for a throwaway demo server.");
    process.exit(1);
  }

  try {
    await mongoose.connect(MONGO_URI);
    console.log("MongoDB connected. Seeding demo data...");

    const byKey = {};
    for (const account of ACCOUNTS) {
      byKey[account.key] = await upsertAccount(account, byKey);
    }

    const s1 = byKey.student1;
    if (!(await Goal.exists({ owner: s1._id }))) {
      await Goal.create([
        {
          owner: s1._id, title: "Pray all five prayers on time", type: "Tarbiyah", priority: "High",
          due: new Date(Date.now() + 14 * DAY).toISOString().slice(0, 10),
          tasks: [{ title: "Set prayer reminders" }, { title: "Track prayers for one week", completed: true, completedAt: new Date() }]
        },
        {
          owner: s1._id, title: "Finish data structures assignment", type: "Academic", priority: "Medium",
          due: new Date(Date.now() + 5 * DAY).toISOString().slice(0, 10), status: "done"
        },
        {
          owner: byKey.student2._id, title: "Read 10 pages daily", type: "Personal", priority: "Low",
          due: new Date(Date.now() + 30 * DAY).toISOString().slice(0, 10)
        },
      ]);
      console.log("  created  sample goals");
    }

    if (!(await MentorSession.exists({ mentee: s1._id }))) {
      const past = new Date(Date.now() - 7 * DAY);
      past.setHours(10, 0, 0, 0);
      const upcoming = new Date(Date.now() + 3 * DAY);
      upcoming.setHours(11, 0, 0, 0);
      await MentorSession.create([
        {
          mentee: s1._id, mentor: byKey.mentor1._id, topic: "Semester planning", startAt: past,
          endAt: new Date(past.getTime() + 30 * 60000), durationMinutes: 30, status: "completed",
          mentorNotes: "Good progress. Focus on time blocking for exams.", feedback: "Very helpful session.", rating: 5,
          completedAt: new Date(past.getTime() + 30 * 60000)
        },
        {
          mentee: s1._id, mentor: byKey.mentor1._id, topic: "Internship preparation", startAt: upcoming,
          endAt: new Date(upcoming.getTime() + 30 * 60000), durationMinutes: 30, status: "confirmed"
        },
      ]);
      console.log("  created  sample sessions");
    }

    if (!(await CounselingRequest.exists({ student: byKey.student2._id }))) {
      await CounselingRequest.create({
        student: byKey.student2._id, mentor: byKey.mentor1._id, topic: "Request an appointment about exam stress", preference: "Online"
      });
      console.log("  created  sample counseling request");
    }

    if (!(await CommunityProgram.exists({}))) {
      try {
        const start = new Date(Date.now() + 10 * DAY);
        const date = start.toISOString().slice(0, 10);
        await CommunityProgram.create({
          title: "Campus Clean-up Drive",
          category: "Volunteering",
          description: "Join fellow students for a morning campus clean-up.",
          date,
          startDate: start,
          endDate: start,
          startTime: "09:00",
          endTime: "12:00",
          venue: "Main campus lawn",
          capacity: 40,
          createdBy: byKey.admin._id,
        });
        console.log("  created  sample community program");
      } catch (error) {
        console.log(`  skipped  community program (${error.message})`);
      }
    }

    console.log("\nDemo accounts (password: " + PASSWORD + "):");
    ACCOUNTS.forEach((a) => console.log(`  ${a.role.padEnd(7)} ${a.email}`));
    console.log("Seed completed.");
  } catch (error) {
    console.error("Seed error:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedDatabase();
