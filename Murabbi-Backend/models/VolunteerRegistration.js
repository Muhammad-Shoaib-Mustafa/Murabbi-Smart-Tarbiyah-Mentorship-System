
const mongoose = require('mongoose');

const volunteerRegistrationSchema = new mongoose.Schema(
  {
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: [true, 'Event reference is required']
    },

    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Student reference is required']
    },

    registrationStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'cancelled'],
      default: 'pending'
    },

    registeredAt: {
      type: Date,
      default: Date.now
    },

    approvedAt: {
      type: Date,
      default: null
    },

    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: ''
    }
  },
  {
    timestamps: true,
    collection: 'volunteerregistrations'
  }
);

// Prevent the same student from registering
// for the same event more than once.
volunteerRegistrationSchema.index(
  { event: 1, student: 1 },
  { unique: true }
);

// Validate approval date
volunteerRegistrationSchema.pre('validate', function (next) {
  if (
    this.registrationStatus === 'approved' &&
    !this.approvedAt
  ) {
    this.approvedAt = new Date();
  }

  if (
    this.registrationStatus !== 'approved'
  ) {
    this.approvedAt = null;
  }

  next();
});

module.exports =
  mongoose.models.VolunteerRegistration ||
  mongoose.model('VolunteerRegistration', volunteerRegistrationSchema);
