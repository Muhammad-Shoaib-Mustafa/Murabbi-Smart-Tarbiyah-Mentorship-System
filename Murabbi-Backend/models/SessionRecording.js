
const mongoose = require('mongoose');

const sessionRecordingSchema = new mongoose.Schema(
  {
    // Existing mentoring session reference.
    // Stored as a string because the existing session system
    // has not yet been connected to a backend Session model.
    sessionId: {
      type: String,
      required: [true, 'Session ID is required'],
      trim: true
    },

    mentor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Mentor reference is required']
    },

    mentee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Mentee reference is required']
    },

    sessionType: {
      type: String,
      enum: ['mentoring', 'counseling'],
      default: 'mentoring'
    },

    // Both participants must explicitly consent.
    consent: {
      mentorConsent: {
        type: Boolean,
        default: false
      },

      mentorConsentAt: {
        type: Date,
        default: null
      },

      menteeConsent: {
        type: Boolean,
        default: false
      },

      menteeConsentAt: {
        type: Date,
        default: null
      }
    },

    // Counseling recordings require additional authorization.
    counselingRecordingApproved: {
      type: Boolean,
      default: false
    },

    recordingEnabled: {
      type: Boolean,
      default: false
    },

    status: {
      type: String,
      enum: [
        'pending-consent',
        'ready',
        'recording',
        'processing',
        'available',
        'failed',
        'deleted'
      ],
      default: 'pending-consent'
    },

    // Store a private storage key, never a public video URL.
    storageKey: {
      type: String,
      default: null,
      select: false
    },

    storageProvider: {
      type: String,
      enum: ['private-cloud', 'private-server'],
      default: 'private-cloud'
    },

    fileSize: {
      type: Number,
      default: 0,
      min: 0
    },

    durationSeconds: {
      type: Number,
      default: 0,
      min: 0
    },

    mimeType: {
      type: String,
      default: null
    },

    startedAt: {
      type: Date,
      default: null
    },

    completedAt: {
      type: Date,
      default: null
    },

    expiresAt: {
      type: Date,
      default: null
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    }
  },
  {
    timestamps: true,
    collection: 'sessionrecordings'
  }
);

// Recording can only be enabled after all consent checks.
sessionRecordingSchema.pre('validate', function (next) {
  const mentorConsented = this.consent?.mentorConsent === true;
  const menteeConsented = this.consent?.menteeConsent === true;

  if (this.consent?.mentorConsent && !this.consent.mentorConsentAt) {
    this.consent.mentorConsentAt = new Date();
  }

  if (this.consent?.menteeConsent && !this.consent.menteeConsentAt) {
    this.consent.menteeConsentAt = new Date();
  }

  if (
    this.sessionType === 'counseling' &&
    !this.counselingRecordingApproved &&
    this.recordingEnabled
  ) {
    this.invalidate(
      'recordingEnabled',
      'Counseling recording requires additional authorization'
    );
  }

  if (this.recordingEnabled && (!mentorConsented || !menteeConsented)) {
    this.invalidate(
      'recordingEnabled',
      'Both mentor and mentee must consent before recording'
    );
  }

  if (
    ['ready', 'recording', 'processing', 'available'].includes(this.status) &&
    !this.recordingEnabled
  ) {
    this.invalidate(
      'status',
      'Recording must be enabled before changing its status'
    );
  }

  if (this.status === 'available' && !this.storageKey) {
    this.invalidate(
      'storageKey',
      'A private storage key is required for an available recording'
    );
  }

  next();
});

// Useful for finding recordings belonging to a session.
sessionRecordingSchema.index({ sessionId: 1 });

// Useful for retrieving a participant's recordings.
sessionRecordingSchema.index({ mentor: 1, createdAt: -1 });
sessionRecordingSchema.index({ mentee: 1, createdAt: -1 });

module.exports =
  mongoose.models.SessionRecording ||
  mongoose.model('SessionRecording', sessionRecordingSchema);
