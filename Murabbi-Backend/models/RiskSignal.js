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
      enum: ["chat", "inactivity", "manual"],
      default: "chat",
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
