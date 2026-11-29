
const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Event title is required'],
      trim: true,
      maxlength: 150
    },

    description: {
      type: String,
      required: [true, 'Event description is required'],
      trim: true
    },

    category: {
      type: String,
      required: [true, 'Event category is required'],
      trim: true
    },

    communityProgram: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CommunityProgram',
      default: null
    },

    location: {
      type: String,
      trim: true,
      default: 'Not specified'
    },

    startDate: {
      type: Date,
      required: [true, 'Event start date is required']
    },

    endDate: {
      type: Date,
      required: [true, 'Event end date is required']
    },

    registrationDeadline: {
      type: Date,
      default: null
    },

    capacity: {
      type: Number,
      required: [true, 'Event capacity is required'],
      min: [1, 'Capacity must be at least 1']
    },

    status: {
      type: String,
      enum: ['draft', 'published', 'ongoing', 'completed', 'cancelled'],
      default: 'draft'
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
    collection: 'events'
  }
);

// Validate event dates
eventSchema.pre('validate', function (next) {
  if (this.startDate && this.endDate && this.endDate < this.startDate) {
    this.invalidate('endDate', 'Event end date cannot be before start date');
  }

  if (
    this.registrationDeadline &&
    this.startDate &&
    this.registrationDeadline > this.startDate
  ) {
    this.invalidate(
      'registrationDeadline',
      'Registration deadline cannot be after the event start date'
    );
  }

  next();
});

module.exports =
  mongoose.models.Event ||
  mongoose.model('Event', eventSchema);
