const mongoose = require("mongoose");

// A wellbeing signal raised for a student. Signals come from sentiment
// analysis of AI chat messages or from automated inactivity checks. Only the
// level and a short reason are stored, never the student's chat text.
const riskSignalSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    level: {
      type: String,
      enum: ["stress", "distress", "inactivity"],
      required: true,
    },

    source: {
      type: String,
      // chat: sentiment analysis, inactivity: no goals or sessions,
      // login: no sign-in for a long time, attendance: missed sessions,
      // concern: reported by the student, manual: added by staff
      enum: ["chat", "inactivity", "login", "attendance", "concern", "manual"],
      default: "chat",
    },

    // Free-text details are only kept for concerns the student chose to report.
    details: {
      type: String,
      default: "",
      trim: true,
      maxlength: 1500,
    },

    escalated: {
      type: Boolean,
      default: false,
      index: true,
    },

    escalatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    escalatedAt: {
      type: Date,
      default: null,
    },

    followUpNote: {
      type: String,
      default: "",
      trim: true,
      maxlength: 1000,
    },

    reason: {
      type: String,
      default: "",
      trim: true,
      maxlength: 300,
    },

    acknowledged: {
      type: Boolean,
      default: false,
      index: true,
    },

    acknowledgedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    acknowledgedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: "risksignals",
  }
);

riskSignalSchema.index({ student: 1, createdAt: -1 });

module.exports =
  mongoose.models.RiskSignal || mongoose.model("RiskSignal", riskSignalSchema);
