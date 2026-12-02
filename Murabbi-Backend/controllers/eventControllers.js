
const mongoose = require('mongoose');

const Event = require('../models/Event');
const CommunityProgram = require('../models/CommunityProgram');

const isAdmin = (req) => ['admin', 'coordinator'].includes(req.user?.role);

const getUserId = (req) => req.user?._id || req.user?.id;


// 1. CREATE EVENT
exports.createEvent = async (req, res) => {
  try {
    if (!isAdmin(req)) {
      return res.status(403).json({
        success: false,
        message: 'Only administrators can create events.'
      });
    }

    const {
      title,
      description,
      category,
      communityProgram,
      location,
      startDate,
      endDate,
      registrationDeadline,
      capacity,
      status
    } = req.body;

    if (
      !title ||
      !description ||
      !category ||
      !startDate ||
      !endDate ||
      capacity === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required event fields.'
      });
    }

    const createdBy = getUserId(req);

    if (!createdBy || !mongoose.isValidObjectId(createdBy)) {
      return res.status(401).json({
        success: false,
        message: 'Valid authenticated user information is required.'
      });
    }

    // Validate optional community program reference.
    if (communityProgram !== undefined && communityProgram !== null) {
      if (!mongoose.isValidObjectId(communityProgram)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid community program ID.'
        });
      }

      const program = await CommunityProgram.findOne({
        _id: communityProgram,
        isArchived: false
      });

      if (!program) {
        return res.status(404).json({
          success: false,
          message: 'Linked community program not found.'
        });
      }
    }

    const event = await Event.create({
      title,
      description,
      category,
      communityProgram: communityProgram || null,
      location,
      startDate,
      endDate,
      registrationDeadline,
      capacity,
      status: status || 'draft',
      createdBy
    });

    return res.status(201).json({
      success: true,
      message: 'Event created successfully.',
      data: event
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};


// 2. GET ALL EVENTS
exports.getAllEvents = async (req, res) => {
  try {
    const filter = {
      isArchived: false
    };

    // Non-admin users can only see published events.
    if (!isAdmin(req)) {
      filter.status = {
        $in: ['published', 'ongoing', 'completed']
      };
    }

    const events = await Event.find(filter)
      .populate('communityProgram', 'title category')
      .populate('createdBy', 'fullName email')
      .sort({ startDate: 1 });

    return res.status(200).json({
      success: true,
      count: events.length,
      data: events
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve events.',
      error: error.message
    });
  }
};


// 3. GET EVENT BY ID
exports.getEventById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event ID.'
      });
    }

    const event = await Event.findById(id)
      .populate('communityProgram', 'title category')
      .populate('createdBy', 'fullName email');

    if (!event || event.isArchived) {
      return res.status(404).json({
        success: false,
        message: 'Event not found.'
      });
    }

    if (
      !isAdmin(req) &&
      !['published', 'ongoing', 'completed'].includes(event.status)
    ) {
      return res.status(403).json({
        success: false,
        message: 'You are not allowed to view this event.'
      });
    }

    return res.status(200).json({
      success: true,
      data: event
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve event.',
      error: error.message
    });
  }
};


// 4. UPDATE EVENT
exports.updateEvent = async (req, res) => {
  try {
    if (!isAdmin(req)) {
      return res.status(403).json({
        success: false,
        message: 'Only administrators can update events.'
      });
    }

    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event ID.'
      });
    }

    const allowedFields = [
      'title',
      'description',
      'category',
      'communityProgram',
      'location',
      'startDate',
      'endDate',
      'registrationDeadline',
      'capacity',
      'status'
    ];

    const updates = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid fields provided for updating.'
      });
    }

    if (
      updates.communityProgram !== undefined &&
      updates.communityProgram !== null
    ) {
      if (!mongoose.isValidObjectId(updates.communityProgram)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid community program ID.'
        });
      }

      const program = await CommunityProgram.findOne({
        _id: updates.communityProgram,
        isArchived: false
      });

      if (!program) {
        return res.status(404).json({
          success: false,
          message: 'Linked community program not found.'
        });
      }
    }

    const event = await Event.findOneAndUpdate(
      { _id: id, isArchived: false },
      { $set: updates },
      {
        new: true,
        runValidators: true
      }
    )
      .populate('communityProgram', 'title category')
      .populate('createdBy', 'fullName email');

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Event updated successfully.',
      data: event
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};


// 5. CANCEL EVENT
exports.cancelEvent = async (req, res) => {
  try {
    if (!isAdmin(req)) {
      return res.status(403).json({
        success: false,
        message: 'Only administrators can cancel events.'
      });
    }

    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event ID.'
      });
    }

    const event = await Event.findOneAndUpdate(
      { _id: id, isArchived: false },
      {
        $set: {
          status: 'cancelled'
        }
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Event cancelled successfully.',
      data: event
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to cancel event.',
      error: error.message
    });
  }
};


// 6. ARCHIVE EVENT
exports.archiveEvent = async (req, res) => {
  try {
    if (!isAdmin(req)) {
      return res.status(403).json({
        success: false,
        message: 'Only administrators can archive events.'
      });
    }

    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event ID.'
      });
    }

    const event = await Event.findOneAndUpdate(
      { _id: id, isArchived: false },
      {
        $set: {
          isArchived: true
        }
      },
      { new: true }
    );

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Event archived successfully.'
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to archive event.',
      error: error.message
    });
  }
};
