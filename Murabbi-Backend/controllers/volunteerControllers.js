
const mongoose = require('mongoose');

const VolunteerRegistration = require('../models/VolunteerRegistration');
const Event = require('../models/Event');

const getUserId = (req) => req.user?._id || req.user?.id;

const isAdmin = (req) => ['admin', 'coordinator'].includes(req.user?.role);


// 1. STUDENT REGISTERS FOR AN EVENT
exports.registerForEvent = async (req, res) => {
  try {
    const studentId = getUserId(req);
    const { eventId } = req.params;

    if (!studentId || !mongoose.isValidObjectId(studentId)) {
      return res.status(401).json({
        success: false,
        message: 'Please log in to register for an event.'
      });
    }

    if (req.user.role !== 'mentee') {
      return res.status(403).json({
        success: false,
        message: 'Only students can register as volunteers.'
      });
    }

    if (!mongoose.isValidObjectId(eventId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event ID.'
      });
    }

    const event = await Event.findOne({
      _id: eventId,
      isArchived: false,
      status: 'published'
    });

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event is unavailable for registration.'
      });
    }

    const now = new Date();

    if (event.startDate <= now) {
      return res.status(400).json({
        success: false,
        message: 'Registration is closed because the event has started.'
      });
    }

    if (event.registrationDeadline && now > event.registrationDeadline) {
      return res.status(400).json({
        success: false,
        message: 'The registration deadline has passed.'
      });
    }

    const existingRegistration = await VolunteerRegistration.findOne({
      event: eventId,
      student: studentId
    });

    if (existingRegistration) {
      return res.status(409).json({
        success: false,
        message: 'You have already registered for this event.',
        data: existingRegistration
      });
    }

    const approvedCount = await VolunteerRegistration.countDocuments({
      event: eventId,
      registrationStatus: 'approved'
    });

    if (approvedCount >= event.capacity) {
      return res.status(400).json({
        success: false,
        message: 'This event has reached its registration capacity.'
      });
    }

    const registration = await VolunteerRegistration.create({
      event: eventId,
      student: studentId,
      registrationStatus: 'pending'
    });

    return res.status(201).json({
      success: true,
      message: 'Your volunteer registration has been submitted.',
      data: registration
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'You have already registered for this event.'
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Failed to register for the event.',
      error: error.message
    });
  }
};


// 2. GET ALL VOLUNTEER REGISTRATIONS
exports.getAllRegistrations = async (req, res) => {
  try {
    if (!isAdmin(req)) {
      return res.status(403).json({
        success: false,
        message: 'Only administrators can view all registrations.'
      });
    }

    const registrations = await VolunteerRegistration.find()
      .populate('student', 'fullName email rollNo department semester')
      .populate('event', 'title category startDate endDate location capacity')
      .sort({ registeredAt: -1 });

    return res.status(200).json({
      success: true,
      count: registrations.length,
      data: registrations
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve registrations.',
      error: error.message
    });
  }
};


// 3. GET LOGGED-IN STUDENT'S REGISTRATIONS
exports.getMyRegistrations = async (req, res) => {
  try {
    const studentId = getUserId(req);

    if (!studentId || !mongoose.isValidObjectId(studentId)) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }

    const registrations = await VolunteerRegistration.find({
      student: studentId
    })
      .populate('event', 'title category startDate endDate location status')
      .sort({ registeredAt: -1 });

    return res.status(200).json({
      success: true,
      count: registrations.length,
      data: registrations
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve your registrations.',
      error: error.message
    });
  }
};


// 4. APPROVE VOLUNTEER REGISTRATION
exports.approveRegistration = async (req, res) => {
  try {
    if (!isAdmin(req)) {
      return res.status(403).json({
        success: false,
        message: 'Only administrators can approve registrations.'
      });
    }

    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid registration ID.'
      });
    }

    const registration = await VolunteerRegistration.findById(id);

    if (!registration) {
      return res.status(404).json({
        success: false,
        message: 'Registration not found.'
      });
    }

    if (registration.registrationStatus === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Cancelled registrations cannot be approved.'
      });
    }

    if (registration.registrationStatus === 'rejected') {
      return res.status(400).json({
        success: false,
        message: 'Rejected registrations cannot be approved.'
      });
    }

    const event = await Event.findOne({
      _id: registration.event,
      isArchived: false,
      status: 'published'
    });

    if (!event) {
      return res.status(400).json({
        success: false,
        message: 'This event is no longer available for approval.'
      });
    }

    if (event.startDate <= new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Registrations cannot be approved after the event has started.'
      });
    }

    const approvedCount = await VolunteerRegistration.countDocuments({
      event: registration.event,
      registrationStatus: 'approved',
      _id: { $ne: registration._id }
    });

    if (approvedCount >= event.capacity) {
      return res.status(400).json({
        success: false,
        message: 'Event capacity has been reached.'
      });
    }

    registration.registrationStatus = 'approved';
    registration.approvedAt = new Date();

    await registration.save();

    return res.status(200).json({
      success: true,
      message: 'Volunteer registration approved successfully.',
      data: registration
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to approve registration.',
      error: error.message
    });
  }
};


// 5. REJECT VOLUNTEER REGISTRATION
exports.rejectRegistration = async (req, res) => {
  try {
    if (!isAdmin(req)) {
      return res.status(403).json({
        success: false,
        message: 'Only administrators can reject registrations.'
      });
    }

    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid registration ID.'
      });
    }

    const registration = await VolunteerRegistration.findById(id);

    if (!registration) {
      return res.status(404).json({
        success: false,
        message: 'Registration not found.'
      });
    }

    if (registration.registrationStatus !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Only pending registrations can be rejected.'
      });
    }

    registration.registrationStatus = 'rejected';
    registration.approvedAt = null;

    await registration.save();

    return res.status(200).json({
      success: true,
      message: 'Volunteer registration rejected.',
      data: registration
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to reject registration.',
      error: error.message
    });
  }
};


// 6. STUDENT CANCELS OWN REGISTRATION
exports.cancelMyRegistration = async (req, res) => {
  try {
    const studentId = getUserId(req);
    const { id } = req.params;

    if (!studentId || !mongoose.isValidObjectId(studentId)) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid registration ID.'
      });
    }

    const registration = await VolunteerRegistration.findOne({
      _id: id,
      student: studentId
    });

    if (!registration) {
      return res.status(404).json({
        success: false,
        message: 'Your registration was not found.'
      });
    }

    if (registration.registrationStatus === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'This registration is already cancelled.'
      });
    }

    registration.registrationStatus = 'cancelled';
    registration.approvedAt = null;

    await registration.save();

    return res.status(200).json({
      success: true,
      message: 'Your registration has been cancelled.',
      data: registration
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to cancel registration.',
      error: error.message
    });
  }
};
