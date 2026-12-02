
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const http = require("http");
const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");

const connectDB = require("./config/db");
const User = require("./models/User");
const { setIO } = require("./services/realtime");

const aiRoutes = require("./routes/airoutes");
const authRoutes = require("./routes/authRoutes");
const adminRoutes = require("./routes/adminRoutes");
const mentorRoutes = require("./routes/mentorRoutes");
const sessionRoutes = require("./routes/sessionRoutes");
const goalRoutes = require("./routes/goalRoutes");
const notificationRoutes = require("./routes/notificationRoutes");

const startGoalReminderJob = require("./jobs/goalReminderJob");
const { startInactivityJob } = require("./jobs/inactivityJob");
const { startSessionReminderJob } = require("./jobs/sessionReminderJob");

const app = express();
const server = http.createServer(app);

// ========================================
// SOCKET.IO CONFIGURATION
// ========================================

// FRONTEND_URL may hold a comma-separated list of allowed origins.
const allowedOrigins = (
  process.env.FRONTEND_URL || "http://localhost:5173,http://localhost:5174"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST", "PATCH"],
    credentials: true
  }
});

// Authenticate socket connections using JWT
io.use(async (socket, next) => {
  try {
    const token =
      socket.handshake.auth?.token ||
      socket.handshake.headers?.authorization?.replace(/^Bearer\s+/i, "");

    if (!token) {
      return next(new Error("Authentication required."));
    }

    if (!process.env.JWT_SECRET) {
      return next(new Error("Authentication configuration error."));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id).select(
      "_id fullName email role isActive"
    );

    if (!user) {
      return next(new Error("User account not found."));
    }

    if (!user.isActive) {
      return next(new Error("User account is deactivated."));
    }

    socket.data.user = {
      id: user._id.toString(),
      role: user.role
    };

    next();

  } catch (error) {
    console.error("Socket authentication error:", error.message);
    next(new Error("Invalid or expired authentication token."));
  }
});

// Join each authenticated user to their private room
io.on("connection", (socket) => {
  const userId = socket.data.user.id;

  socket.join(`user:${userId}`);

  console.log(
    `Notification socket connected: ${userId} (${socket.data.user.role})`
  );

  socket.on("disconnect", (reason) => {
    console.log(
      `Notification socket disconnected: ${userId} (${reason})`
    );
  });
});

// Make Socket.IO available to notification controller
setIO(io);

// ========================================
// MIDDLEWARE
// ========================================

app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

// ========================================
// HEALTH CHECK
// ========================================

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    service: "Muraabi AI Smart Tarbiyah Mentor System",
    database:
      mongoose.connection.readyState === 1
        ? "connected"
        : "disconnected",
    socketIO: io.engine ? "enabled" : "disabled",
    message: "Backend is running successfully"
  });
});

// ========================================
// API ROUTES
// ========================================

app.use("/api/auth", authRoutes);
app.use("/api/sessions", sessionRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/mentor", mentorRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/goals", goalRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/community", require("./routes/communityRoutes"));
app.use("/api/events", require("./routes/eventRoutes"));
app.use("/api/volunteers", require("./routes/volunteerRoutes"));
app.use("/api/participation", require("./routes/participationRoutes"));
app.use("/api/recordings", require("./routes/recordingRoutes"));
app.use("/api/counseling", require("./routes/counselingRoutes"));
app.use("/api/risk-alerts", require("./routes/riskRoutes"));
app.use("/api/settings", require("./routes/settingsRoutes"));
app.use("/api/analytics", require("./routes/analyticsRoutes"));

// ========================================
// 404 HANDLER
// ========================================

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found"
  });
});

// ========================================
// ERROR HANDLER
// ========================================

app.use((error, req, res, next) => {
  console.error("Server Error:", error);

  res.status(500).json({
    success: false,
    message: error.message || "Internal Server Error"
  });
});

// ========================================
// START BACKEND
// ========================================

const startServer = async () => {
  try {
    await connectDB();

    startGoalReminderJob();
    startInactivityJob();
    startSessionReminderJob();

    const PORT = process.env.PORT || 5000;

    server.listen(PORT, () => {
      console.log("================================");
      console.log("MURAABI BACKEND STARTED");
      console.log(`Server: http://localhost:${PORT}`);
      console.log(`Health: http://localhost:${PORT}/api/health`);
      console.log("Socket.IO: Enabled");
      console.log("Authentication: /api/auth");
      console.log("Admin Routes: /api/admin");
      console.log("Mentor Routes: /api/mentor");
      console.log("Session Routes: /api/sessions");
      console.log("AI Routes: /api/ai");
      console.log("Goals Routes: /api/goals");
      console.log("Notification Routes: /api/notifications");
      console.log("Community Routes: /api/community");
      console.log("Events / Volunteers / Participation: /api/events, /api/volunteers, /api/participation");
      console.log("Recordings: /api/recordings");
      console.log("Counseling: /api/counseling");
      console.log("Risk Alerts: /api/risk-alerts");
      console.log("Settings: /api/settings, Analytics: /api/analytics");
      console.log("Goal Reminder Scheduler: Started");
      console.log("MongoDB: Connected");
      console.log("================================");
    });

  } catch (error) {
    console.error("Backend startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
