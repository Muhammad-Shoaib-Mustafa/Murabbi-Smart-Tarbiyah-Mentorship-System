const mongoose = require('mongoose');
const CommunityProgram = require('../models/CommunityProgram');

// Check whether the logged-in user is an admin.
const isAdmin = (req) => ['admin', 'coordinator'].includes(req.user?.role);

// Get the authenticated user's MongoDB ID.
const getUserId = (req) => req.user?._id || req.user?.id;


// 1. CREATE COMMUNITY PROGRAM
exports.createCommunityProgram = async (req, res) => {
  try {
    if (!isAdmin(req)) {
      return res.status(403).json({
        success: false,
        message: 'Only administrators can create community programs.'
      });
    }

    const {
      title,
      description,
      category,
      location,
      venue,
      date,
      startTime,
      endTime,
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
      !date ||
      !startTime ||
      !endTime ||
      !startDate ||
      !endDate ||
      !venue ||
      capacity === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required program fields.'
      });
    }

    const dateIsValid = /^\d{4}-\d{2}-\d{2}$/.test(String(date));

    const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

    const startStamp = new Date(startDate);
    const endStamp = new Date(endDate);

    if (
      !dateIsValid ||
      !timePattern.test(String(startTime)) ||
      !timePattern.test(String(endTime)) ||
      Number.isNaN(startStamp.getTime()) ||
      Number.isNaN(endStamp.getTime()) ||
      endStamp <= startStamp ||
      !Number.isInteger(Number(capacity)) ||
      Number(capacity) < 1
    ) {
      return res.status(400).json({
        success: false,
        message: 'Enter a valid event date, start/end time, and positive whole-number capacity.'
      });
    }

    const createdBy = getUserId(req);

    if (!createdBy || !mongoose.isValidObjectId(createdBy)) {
      return res.status(401).json({
        success: false,
        message: 'Valid authenticated user information is required.'
      });
    }

    const program = await CommunityProgram.create({
      title,
      description,
      category,
      location: venue || location,
      venue: venue || location,
      date,
      startTime,
      endTime,
      startDate,
      endDate,
      registrationDeadline,
      capacity,
      status: status || 'draft',
      createdBy
    });

    return res.status(201).json({
      success: true,
      message: 'Community program created successfully.',
      data: program
    });

  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};


// 2. GET ALL COMMUNITY PROGRAMS
exports.getAllCommunityPrograms = async (req, res) => {
  try {
    const admin = isAdmin(req);

    const filter = {
      isArchived: false
    };

    // Students and mentors can see upcoming programs.
    if (!admin) {
      filter.status = {
        $in: ['published', 'upcoming', 'ongoing', 'completed']
      };
    }

    const programs = await CommunityProgram.find(filter)
      .populate('createdBy', 'fullName email')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: programs.length,
      data: programs
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve community programs.',
      error: error.message
    });
  }
};


// 3. GET SINGLE COMMUNITY PROGRAM
exports.getCommunityProgramById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid community program ID.'
      });
    }

    const program = await CommunityProgram.findById(id)
      .populate('createdBy', 'fullName email');

    if (!program || program.isArchived) {
      return res.status(404).json({
        success: false,
        message: 'Community program not found.'
      });
    }

    // Non-admin users cannot view unpublished programs.
    if (
      !isAdmin(req) &&
      !['published', 'upcoming', 'ongoing', 'completed'].includes(program.status)
    ) {
      return res.status(403).json({
        success: false,
        message: 'You are not allowed to view this program.'
      });
    }

    return res.status(200).json({
      success: true,
      data: program
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve community program.',
      error: error.message
    });
  }
};


// 4. UPDATE COMMUNITY PROGRAM
exports.updateCommunityProgram = async (req, res) => {
  try {
    if (!isAdmin(req)) {
      return res.status(403).json({
        success: false,
        message: 'Only administrators can update community programs.'
      });
    }

    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid community program ID.'
      });
    }

    const allowedFields = [
      'title',
      'description',
      'category',
      'location',
      'venue',
      'date',
      'startTime',
      'endTime',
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

    const program = await CommunityProgram.findOneAndUpdate(
      {
        _id: id,
        isArchived: false
      },
      {
        $set: updates
      },
      {
        new: true,
        runValidators: true
      }
    ).populate('createdBy', 'fullName email');

    if (!program) {
      return res.status(404).json({
        success: false,
        message: 'Community program not found.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Community program updated successfully.',
      data: program
    });

  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};


// 5. ARCHIVE COMMUNITY PROGRAM
exports.deleteCommunityProgram = async (req, res) => {
  try {
    if (!isAdmin(req)) {
      return res.status(403).json({
        success: false,
        message: 'Only administrators can archive community programs.'
      });
    }

    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid community program ID.'
      });
    }

    const program = await CommunityProgram.findOneAndUpdate(
      {
        _id: id,
        isArchived: false
      },
      {
        $set: {
          isArchived: true
        }
      },
      {
        new: true
      }
    );

    if (!program) {
      return res.status(404).json({
        success: false,
        message: 'Community program not found.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Community program archived successfully.'
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to archive community program.',
      error: error.message
    });
  }
};