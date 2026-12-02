
const mongoose = require('mongoose');

const Participation = require('../models/Participation');
const VolunteerRegistration = require('../models/VolunteerRegistration');
const Event = require('../models/Event');

const isAdmin = (req) => ['admin', 'coordinator'].includes(req.user?.role);

const getUserId = (req) => req.user?._id || req.user?.id;


// 1. MARK STUDENT ATTENDANCE
exports.markAttendance = async (req, res) => {
  try {
    if (!isAdmin(req)) {
      return res.status(403).json({
        success: false,
        message: 'Only administrators can mark attendance.'
      });
    }

    const { registrationId, attendanceStatus, remarks } = req.body;

    if (!mongoose.isValidObjectId(registrationId)) {
      return res.status(400).json({
        success: false,
        message: 'Valid registration ID is required.'
      });
    }

    if (!['present', 'absent', 'excused'].includes(attendanceStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid attendance status.'
      });
    }

    const registration = await VolunteerRegistration.findById(registrationId);

    if (!registration) {
      return res.status(404).json({
        success: false,
        message: 'Volunteer registration not found.'
      });
    }

    if (registration.registrationStatus !== 'approved') {
      return res.status(400).json({
        success: false,
        message: 'Attendance can only be marked for approved registrations.'
      });
    }

    const participation = await Participation.findOneAndUpdate(
      {
        student: registration.student,
        event: registration.event
      },
      {
        $set: {
          student: registration.student,
          event: registration.event,
          volunteerRegistration: registration._id,
          attendanceStatus,
          attendanceMarkedAt: new Date(),
          remarks: remarks || '',
          recordedBy: getUserId(req)
        }
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true
      }
    );

    return res.status(200).json({
      success: true,
      message: 'Student attendance recorded successfully.',
      data: participation
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to mark attendance.',
      error: error.message
    });
  }
};


// 2. GET ALL PARTICIPATION RECORDS
exports.getAllParticipations = async (req, res) => {
  try {
    if (!isAdmin(req)) {
      return res.status(403).json({
        success: false,
        message: 'Only administrators can view all participation records.'
      });
    }

    const records = await Participation.find()
      .populate('student', 'fullName email rollNo department semester')
      .populate('event', 'title category startDate location')
      .populate('recordedBy', 'fullName email')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: records.length,
      data: records
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve participation records.',
      error: error.message
    });
  }
};


// 3. GET LOGGED-IN STUDENT'S PARTICIPATION HISTORY
exports.getMyParticipation = async (req, res) => {
  try {
    const studentId = getUserId(req);

    if (!studentId || !mongoose.isValidObjectId(studentId)) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }

    const records = await Participation.find({
      student: studentId
    })
      .populate('event', 'title category startDate endDate location')
      .sort({ createdAt: -1 });

    const approvedVolunteerHours = records
      .filter(
        record =>
          record.attendanceStatus === 'present' &&
          record.hoursApproved
      )
      .reduce(
        (total, record) => total + record.volunteerHours,
        0
      );

    return res.status(200).json({
      success: true,
      count: records.length,
      approvedVolunteerHours,
      data: records
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve participation history.',
      error: error.message
    });
  }
};


// 4. APPROVE VOLUNTEER HOURS
exports.approveVolunteerHours = async (req, res) => {
  try {
    if (!isAdmin(req)) {
      return res.status(403).json({
        success: false,
        message: 'Only administrators can approve volunteer hours.'
      });
    }

    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid participation ID.'
      });
    }

    const { volunteerHours } = req.body;

    if (
      volunteerHours === undefined ||
      !Number.isFinite(volunteerHours) ||
      volunteerHours < 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please provide valid volunteer hours.'
      });
    }

    const participation = await Participation.findById(id);

    if (!participation) {
      return res.status(404).json({
        success: false,
        message: 'Participation record not found.'
      });
    }

    if (participation.attendanceStatus !== 'present') {
      return res.status(400).json({
        success: false,
        message: 'Only present students can receive approved volunteer hours.'
      });
    }

    participation.volunteerHours = volunteerHours;
    participation.hoursApproved = true;

    await participation.save();

    return res.status(200).json({
      success: true,
      message: 'Volunteer hours approved successfully.',
      data: participation
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: 'Failed to approve volunteer hours.',
      error: error.message
    });
  }
};


// 5. ADD LEADERSHIP ROLE AND ACHIEVEMENT
exports.updateAchievement = async (req, res) => {
  try {
    if (!isAdmin(req)) {
      return res.status(403).json({
        success: false,
        message: 'Only administrators can update achievements.'
      });
    }

    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid participation ID.'
      });
    }

    const { leadershipRole, achievement, remarks } = req.body;

    const updates = {};

    if (leadershipRole !== undefined) {
      updates.leadershipRole = leadershipRole;
    }

    if (achievement !== undefined) {
      updates.achievement = achievement;
    }

    if (remarks !== undefined) {
      updates.remarks = remarks;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Provide at least one field to update.'
      });
    }

    const participation = await Participation.findByIdAndUpdate(
      id,
      { $set: updates },
      {
        new: true,
        runValidators: true
      }
    );

    if (!participation) {
      return res.status(404).json({
        success: false,
        message: 'Participation record not found.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Student achievement updated successfully.',
      data: participation
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};


// 6. ISSUE CERTIFICATE
exports.issueCertificate = async (req, res) => {
  try {
    if (!isAdmin(req)) {
      return res.status(403).json({
        success: false,
        message: 'Only administrators can issue certificates.'
      });
    }

    const { id } = req.params;
    const { certificateId, fileUrl } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid participation ID.'
      });
    }

    if (!certificateId || !certificateId.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Certificate ID is required.'
      });
    }

    const participation = await Participation.findById(id);

    if (!participation) {
      return res.status(404).json({
        success: false,
        message: 'Participation record not found.'
      });
    }

    if (
      participation.attendanceStatus !== 'present' ||
      !participation.hoursApproved
    ) {
      return res.status(400).json({
        success: false,
        message: 'Certificate requires present attendance and approved volunteer hours.'
      });
    }

    participation.certificate = {
      issued: true,
      certificateId: certificateId.trim(),
      issuedAt: new Date(),
      fileUrl: fileUrl || null
    };

    await participation.save();

    return res.status(200).json({
      success: true,
      message: 'Certificate issued successfully.',
      data: participation
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};


// 7. GET STUDENT PARTICIPATION BY ID (ADMIN)
exports.getParticipationById = async (req, res) => {
  try {
    if (!isAdmin(req)) {
      return res.status(403).json({
        success: false,
        message: 'Only administrators can access this record.'
      });
    }

    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid participation ID.'
      });
    }

    const record = await Participation.findById(id)
      .populate('student', 'fullName email rollNo department semester')
      .populate('event', 'title category startDate endDate location')
      .populate('recordedBy', 'fullName email');

    if (!record) {
      return res.status(404).json({
        success: false,
        message: 'Participation record not found.'
      });
    }

    return res.status(200).json({
      success: true,
      data: record
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve participation record.',
      error: error.message
    });
  }
};
