
const mongoose = require("mongoose");

const mentorSessionSchema = new mongoose.Schema(
  {
    mentee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    mentor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    topic: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150
    },

    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: ""
    },

    startAt: {
      type: Date,
      required: true
    },

    endAt: {
      type: Date,
      required: true
    },

    durationMinutes: {
      type: Number,
      enum: [30, 45, 60],
      default: 30
    },

    mode: {
      type: String,
      enum: ["online", "in-person"],
      default: "online"
    },

    meetingLink: {
      type: String,
      trim: true,
      default: ""
    },

    status: {
      type: String,
      enum: ["pending", "confirmed", "completed", "cancelled"],
      default: "pending"
    },

    mentorNotes: {
      type: String,
      trim: true,
      maxlength: 5000,
      default: ""
    },

    // Mentor follow-up for the student after a completed session
    mentorFeedback: {
      type: String,
      trim: true,
      maxlength: 1500,
      default: ""
    },

    mentorRating: {
      type: Number,
      min: 1,
      max: 5,
      default: null
    },

    mentorFeedbackAt: {
      type: Date,
      default: null
    },

    feedback: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: ""
    },

    rating: {
      type: Number,
      min: 1,
      max: 5,
      default: null
    },

    cancellationReason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ""
    },

    reminderSentAt: {
      type: Date,
      default: null
    },

    completedAt: {
      type: Date,
      default: null
    },

    rescheduleHistory: [
      {
        previousStartAt: Date,
        previousEndAt: Date,
        newStartAt: Date,
        newEndAt: Date,
        changedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User"
        },
        changedAt: {
          type: Date,
          default: Date.now
        }
      }
    ]
  },
  {
    timestamps: true
  }
);

// Useful indexes for session queries
mentorSessionSchema.index({ mentor: 1, startAt: 1 });
mentorSessionSchema.index({ mentee: 1, startAt: 1 });
mentorSessionSchema.index({ status: 1, startAt: 1 });

module.exports =
  mongoose.models.MentorSession ||
  mongoose.model("MentorSession", mentorSessionSchema);
