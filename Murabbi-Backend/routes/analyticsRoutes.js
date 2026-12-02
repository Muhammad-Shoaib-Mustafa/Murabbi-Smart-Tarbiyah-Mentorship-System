const express = require("express");
const router = express.Router();

const { protect, authorize } = require("../middleware/authMiddleware");
const User = require("../models/User");
const Goal = require("../models/Goal");
const MentorSession = require("../models/MentorSession");
const RiskSignal = require("../models/RiskSignal");
const CounselingRequest = require("../models/CounselingRequest");

const DAY = 24 * 60 * 60 * 1000;
const GROWTH_WINDOW_DAYS = 90;

router.use(protect);

// Growth score: share of goals in the last 90 days that were completed.
// A goal counts when it was created, due or completed inside the window.
const growthOf = (goals, now = Date.now()) => {
  const since = now - GROWTH_WINDOW_DAYS * DAY;
  const inWindow = goals.filter((goal) => {
    const created = new Date(goal.createdAt).getTime();
    const completed = goal.completedAt ? new Date(goal.completedAt).getTime() : 0;
    const due = goal.due ? new Date(goal.due).getTime() : 0;
    return created >= since || completed >= since || (due >= since && due <= now + 365 * DAY);
  });
  const done = inWindow.filter((goal) => goal.status === "done").length;
  return {
    goalsInWindow: inWindow.length,
    completedInWindow: done,
    growthScore: inWindow.length ? Math.round((done / inWindow.length) * 100) : 0,
  };
};

const weekStart = (date) => {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return start;
};

// ========================================
// STUDENT: own growth score (last 90 days)
// ========================================

router.get("/my-growth", authorize("mentee"), async (req, res) => {
  try {
    const goals = await Goal.find({ owner: req.user._id }).lean();
    return res.json({ success: true, windowDays: GROWTH_WINDOW_DAYS, ...growthOf(goals) });
  } catch (error) {
    console.error("Growth score error:", error);
    return res.status(500).json({ success: false, message: "Unable to calculate the growth score." });
  }
});

// ========================================
// ADMIN: institutional analytics
// ?anonymize=true replaces student names with neutral labels
// ?department=Computer Science limits the student data to one department
// ========================================

router.get("/overview", authorize("admin"), async (req, res) => {
  try {
    const anonymize = req.query.anonymize === "true";
    const department = String(req.query.department || "").trim();
    const now = Date.now();
    const monthAgo = new Date(now - 30 * DAY);

    const studentFilter = { role: "mentee" };
    if (department) studentFilter.department = department;

    const [students, mentors, coordinators, allDepartments] = await Promise.all([
      User.find(studentFilter).select("_id fullName email department assignedMentor lastLoginAt isActive createdAt").lean(),
      User.find({ role: "mentor" }).select("_id fullName email department isActive capacity").lean(),
      User.countDocuments({ role: "coordinator" }),
      User.distinct("department", { role: "mentee" }),
    ]);
    const studentIds = students.map((student) => student._id);

    const [goals, sessions, signals, counselingPending] = await Promise.all([
      Goal.find({ owner: { $in: studentIds } }).select("owner status createdAt completedAt due updatedAt approvalStatus").lean(),
      MentorSession.find({ mentee: { $in: studentIds } }).select("mentee mentor status startAt completedAt rating").lean(),
      RiskSignal.find({ student: { $in: studentIds }, createdAt: { $gte: new Date(now - 56 * DAY) } })
        .select("student level source acknowledged escalated createdAt")
        .lean(),
      CounselingRequest.countDocuments({ status: "Pending" }).catch(() => 0),
    ]);

    const goalsByStudent = new Map();
    goals.forEach((goal) => {
      const key = String(goal.owner);
      if (!goalsByStudent.has(key)) goalsByStudent.set(key, []);
      goalsByStudent.get(key).push(goal);
    });

    const openRecent = signals.filter((signal) => !signal.acknowledged && new Date(signal.createdAt) >= monthAgo);
    const riskByStudent = new Map();
    openRecent.forEach((signal) => {
      const key = String(signal.student);
      const current = riskByStudent.get(key);
      const level = signal.level === "distress" ? "High" : "Medium";
      if (current !== "High") riskByStudent.set(key, level);
    });

    const sessionsByStudent = new Map();
    sessions.forEach((session) => {
      const key = String(session.mentee);
      if (!sessionsByStudent.has(key)) sessionsByStudent.set(key, []);
      sessionsByStudent.get(key).push(session);
    });

    // Per-student rows (names hidden when anonymized)
    const studentRows = students.map((student, index) => {
      const growth = growthOf(goalsByStudent.get(String(student._id)) || [], now);
      const own = sessionsByStudent.get(String(student._id)) || [];
      return {
        id: anonymize ? undefined : String(student._id),
        name: anonymize ? `Student ${index + 1}` : student.fullName,
        email: anonymize ? undefined : student.email,
        department: student.department || "Not set",
        growthScore: growth.growthScore,
        goalsInWindow: growth.goalsInWindow,
        completedSessions: own.filter((session) => session.status === "completed").length,
        risk: riskByStudent.get(String(student._id)) || "Low",
        lastLoginAt: anonymize ? undefined : student.lastLoginAt,
        mentorId: student.assignedMentor ? String(student.assignedMentor) : null,
      };
    });

    const average = (values) =>
      values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) : 0;

    // KPIs
    const kpis = {
      students: students.length,
      activeStudents: students.filter((student) => student.lastLoginAt && new Date(student.lastLoginAt) >= monthAgo).length,
      mentors: mentors.length,
      coordinators,
      assignedStudents: students.filter((student) => student.assignedMentor).length,
      atRiskStudents: riskByStudent.size,
      highRiskStudents: [...riskByStudent.values()].filter((level) => level === "High").length,
      averageGrowthScore: average(studentRows.map((row) => row.growthScore)),
      sessionsTotal: sessions.length,
      sessionsCompleted: sessions.filter((session) => session.status === "completed").length,
      sessionsPending: sessions.filter((session) => session.status === "pending").length,
      openAlerts: openRecent.length,
      escalatedAlerts: openRecent.filter((signal) => signal.escalated).length,
      counselingPending,
    };

    // Weekly trends for the last 8 weeks
    const firstWeek = weekStart(new Date(now - 7 * 7 * DAY));
    const trends = Array.from({ length: 8 }, (_, index) => {
      const start = new Date(firstWeek.getTime() + index * 7 * DAY);
      const end = new Date(start.getTime() + 7 * DAY);
      const inWeek = (value) => value && new Date(value) >= start && new Date(value) < end;
      return {
        week: [start.getFullYear(), String(start.getMonth() + 1).padStart(2, "0"), String(start.getDate()).padStart(2, "0")].join("-"),
        riskMedium: signals.filter((signal) => signal.level !== "distress" && inWeek(signal.createdAt)).length,
        riskHigh: signals.filter((signal) => signal.level === "distress" && inWeek(signal.createdAt)).length,
        sessionsCompleted: sessions.filter((session) => session.status === "completed" && inWeek(session.completedAt || session.startAt)).length,
        goalsCompleted: goals.filter((goal) => goal.status === "done" && inWeek(goal.completedAt || goal.updatedAt)).length,
      };
    });

    // Mentor ranking
    const mentorRanking = mentors
      .map((mentor) => {
        const assigned = studentRows.filter((row) => row.mentorId === String(mentor._id));
        const own = sessions.filter((session) => String(session.mentor) === String(mentor._id));
        const completed = own.filter((session) => session.status === "completed");
        const rated = completed.filter((session) => typeof session.rating === "number" && session.rating > 0);
        const avgRating = rated.length
          ? Math.round((rated.reduce((sum, session) => sum + session.rating, 0) / rated.length) * 10) / 10
          : null;
        const avgGrowth = average(assigned.map((row) => row.growthScore));
        const atRisk = assigned.filter((row) => row.risk !== "Low").length;
        // Weighted score out of 100: mentee growth 50%, rating 30%, session activity 20%.
        const activity = assigned.length ? Math.min(completed.length / (assigned.length * 2), 1) : 0;
        const score = Math.round(avgGrowth * 0.5 + (avgRating ? (avgRating / 5) * 100 : 0) * 0.3 + activity * 100 * 0.2);
        return {
          id: String(mentor._id),
          name: mentor.fullName,
          department: mentor.department || "Not set",
          isActive: mentor.isActive !== false,
          assignedStudents: assigned.length,
          capacity: mentor.capacity || 8,
          completedSessions: completed.length,
          averageRating: avgRating,
          averageMenteeGrowth: avgGrowth,
          studentsAtRisk: atRisk,
          score,
        };
      })
      .sort((a, b) => b.score - a.score)
      .map((row, index) => ({ ...row, rank: index + 1 }));

    // Department breakdown
    const departments = [...new Set(studentRows.map((row) => row.department))].map((name) => {
      const rows = studentRows.filter((row) => row.department === name);
      return {
        department: name,
        students: rows.length,
        averageGrowthScore: average(rows.map((row) => row.growthScore)),
        atRisk: rows.filter((row) => row.risk !== "Low").length,
        completedSessions: rows.reduce((sum, row) => sum + row.completedSessions, 0),
      };
    });

    return res.json({
      success: true,
      anonymized: anonymize,
      department: department || null,
      departmentOptions: allDepartments.filter(Boolean).sort(),
      growthWindowDays: GROWTH_WINDOW_DAYS,
      kpis,
      trends,
      mentorRanking,
      departments,
      students: studentRows.map(({ mentorId, ...row }) => row),
    });
  } catch (error) {
    console.error("Analytics overview error:", error);
    return res.status(500).json({ success: false, message: "Unable to load analytics." });
  }
});

module.exports = router;
