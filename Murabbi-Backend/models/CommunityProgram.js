const mongoose = require('mongoose');

const communityProgramSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Program title is required'],
      trim: true,
      maxlength: 150
    },

    description: {
      type: String,
      required: [true, 'Program description is required'],
      trim: true
    },

    category: {
      type: String,
      trim: true,
      default: 'General'
    },

    location: {
      type: String,
      trim: true,
      default: 'Not specified'
    },

    // Event details
    venue: {
      type: String,
      required: true,
      trim: true
    },

    date: {
      type: String,
      required: true,
      trim: true,
      match: /^\d{4}-\d{2}-\d{2}$/
    },

    startTime: {
      type: String,
      required: true,
      trim: true
    },

    endTime: {
      type: String,
      required: true,
      trim: true
    },

    // Date and time timestamps
    startDate: {
      type: Date,
      required: [true, 'Start date is required']
    },

    endDate: {
      type: Date,
      required: [true, 'End date is required']
    },

    capacity: {
      type: Number,
      required: true,
      min: 1
    },

    status: {
      type: String,
      enum: [
        'draft',
        'upcoming',
        'ongoing',
        'completed',
        'cancelled'
      ],
      default: 'upcoming'
    },

    isArchived: {
      type: Boolean,
      default: false
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    }
  },
  {
    timestamps: true,
    collection: 'communityprograms'
  }
);

// Validate program dates
communityProgramSchema.pre('validate', function (next) {
  if (
    this.startDate &&
    this.endDate &&
    this.endDate < this.startDate
  ) {
    this.invalidate(
      'endDate',
      'End date cannot be earlier than start date'
    );
  }

  next();
});

// Improve program listing queries
communityProgramSchema.index({ status: 1, startDate: 1 });
communityProgramSchema.index({ isArchived: 1 });

module.exports =
  mongoose.models.CommunityProgram ||
  mongoose.model('CommunityProgram', communityProgramSchema);