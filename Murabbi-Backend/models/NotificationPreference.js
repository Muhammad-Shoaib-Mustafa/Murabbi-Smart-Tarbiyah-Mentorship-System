
const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },

  emailEnabled: {
    type: Boolean,
    default: true
  },

  pushEnabled: {
    type: Boolean,
    default: false
  },

  whatsappEnabled: {
    type: Boolean,
    default: false
  },

  whatsappOptIn: {
    type: Boolean,
    default: false
  },

  phoneE164: {
    type: String,
    default: ''
  }

}, {
  timestamps: true,
  collection: 'notificationpreferences'
});

module.exports = mongoose.models.NotificationPreference ||
  mongoose.model('NotificationPreference', schema);
