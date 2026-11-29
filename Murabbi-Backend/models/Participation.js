
const mongoose = require('mongoose');

const participationSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Student reference is required']
    },

    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: [true, 'Event reference is required']
    },

    volunteerRegistration: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'VolunteerRegistration',
      default: null
    },

    attendanceStatus: {
      type: String,
      enum: ['not-marked', 'present', 'absent', 'excused'],
      default: 'not-marked'
    },

    attendanceMarkedAt: {
      type: Date,
      default: null
    },

    volunteerHours: {
      type: Number,
      default: 0,
      min: [0, 'Volunteer hours cannot be negative']
    },

    hoursApproved: {
      type: Boolean,
      default: false
    },

    leadershipRole: {
      type: String,
      trim: true,
      default: null,
      maxlength: 150
    },

    achievement: {
      type: String,
      trim: true,
      default: null,
      maxlength: 500
    },

    certificate: {
      issued: {
        type: Boolean,
        default: false
      },

      certificateId: {
        type: String,
        default: null,
        trim: true
      },

      issuedAt: {
        type: Date,
        default: null
      },

      fileUrl: {
        type: String,
        default: null
      }
    },

    remarks: {
      type: String,
      trim: true,
      default: '',
      maxlength: 1000
    },

    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    }
  },
  {
    timestamps: true,
    collection: 'participations'
  }
);

// One participation record per student per event.
participationSchema.index(
  { student: 1, event: 1 },
  { unique: true }
);

// Attendance and volunteer-hour validation.
participationSchema.pre('validate', function (next) {
  if (this.attendanceStatus === 'not-marked') {
    this.attendanceMarkedAt = null;
  } else if (!this.attendanceMarkedAt) {
    this.attendanceMarkedAt = new Date();
  }

  // Hours can only be approved for present students.
  if (
    this.hoursApproved &&
    this.attendanceStatus !== 'present'
  ) {
    this.invalidate(
      'hoursApproved',
      'Volunteer hours can only be approved for present students'
    );
  }

  // Certificates can only be issued for approved participation.
  if (
    this.certificate?.issued &&
    (
      this.attendanceStatus !== 'present' ||
      !this.hoursApproved
    )
  ) {
    this.invalidate(
      'certificate.issued',
      'Certificate requires present attendance and approved volunteer hours'
    );
  }

  if (this.certificate?.issued) {
    if (!this.certificate.certificateId) {
      this.invalidate(
        'certificate.certificateId',
        'Certificate ID is required'
      );
    }

    if (!this.certificate.issuedAt) {
      this.certificate.issuedAt = new Date();
    }
  }

  next();
});

module.exports =
  mongoose.models.Participation ||
  mongoose.model('Participation', participationSchema);
