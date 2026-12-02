const mongoose = require("mongoose");

const counselingRequestSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    // Mentor assigned to the student when the request was made.
    mentor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },

    topic: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    preference: {
      type: String,
      enum: ["In person", "Online", "Phone"],
      default: "In person",
    },

    urgency: {
      type: String,
      enum: ["Normal", "Soon", "Urgent"],
      default: "Normal",
    },

    status: {
      type: String,
      enum: ["Pending", "Accepted", "Scheduled", "Completed", "Declined", "Cancelled"],
      default: "Pending",
      index: true,
    },

    scheduledFor: {
      type: String,
      default: "",
      trim: true,
      maxlength: 100,
    },

    response: {
      type: String,
      default: "",
      trim: true,
      maxlength: 1000,
    },

    respondedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    respondedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: "counselingrequests",
  }
);

counselingRequestSchema.index({ student: 1, createdAt: -1 });

module.exports =
  mongoose.models.CounselingRequest ||
  mongoose.model("CounselingRequest", counselingRequestSchema);
