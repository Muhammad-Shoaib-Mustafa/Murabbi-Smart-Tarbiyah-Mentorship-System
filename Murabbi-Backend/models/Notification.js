
const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },

  recipientEmail: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
    index: true
  },

  recipientRole: {
    type: String,
    default: ''
  },

  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },

  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 160
  },

  message: {
    type: String,
    required: true,
    trim: true,
    maxlength: 3000
  },

  type: {
    type: String,
    default: 'info'
  },

  link: {
    type: String,
    default: ''
  },

  channels: {
    type: [String],
    default: ['inapp']
  },

  isRead: {
    type: Boolean,
    default: false,
    index: true
  },

  readAt: {
    type: Date,
    default: null
  },

  // DELIVERY STATUS
  delivery: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  }

}, {
  timestamps: true,
  collection: 'notifications'
});

notificationSchema.index({
  recipient: 1,
  createdAt: -1
});

module.exports = mongoose.models.Notification ||
  mongoose.model('Notification', notificationSchema);
