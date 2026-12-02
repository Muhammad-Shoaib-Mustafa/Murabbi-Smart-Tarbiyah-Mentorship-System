
const mongoose = require('mongoose');

const goalTaskSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 180 },
  completed: { type: Boolean, default: false },
  completedAt: { type: Date, default: null }
}, { _id: true });

const goalSchema = new mongoose.Schema({
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, default: '', trim: true, maxlength: 1500 },
  type: { type: String, default: 'Personal', trim: true },
  priority: {
    type: String,
    enum: ['Low', 'Medium', 'High'],
    default: 'Medium'
  },
  startDate: { type: Date, default: Date.now },
  due: { type: String, default: '' },
  reminderAt: { type: Date, default: null },
  reminderFrequency: {
    type: String,
    enum: ['once', 'daily', 'weekly'],
    default: 'once'
  },
  reminderSentAt: { type: Date, default: null },
  tasks: { type: [goalTaskSchema], default: [] },
  status: {
    type: String,
    enum: ['pending', 'done', 'missed'],
    default: 'pending'
  },
  mentorReview: { type: String, default: '', maxlength: 2000 },
  // Mentor decision on the goal: approved, rejected (needs changes) or pending review
  approvalStatus: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  completedAt: { type: Date, default: null },
  reviewedAt: { type: Date, default: null }
}, {
  timestamps: true,
  collection: 'goals'
});

// Record when a goal was completed, for the 90-day growth score.
goalSchema.pre('save', function () {
  if (this.isModified('status')) {
    this.completedAt = this.status === 'done' ? (this.completedAt || new Date()) : null;
  }
});

goalSchema.index({ owner: 1, createdAt: -1 });
goalSchema.index({ reminderAt: 1, reminderSentAt: 1 });

module.exports = mongoose.models.Goal ||
  mongoose.model('Goal', goalSchema);
