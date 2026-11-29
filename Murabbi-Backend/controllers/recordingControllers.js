
const mongoose = require('mongoose');

const SessionRecording = require('../models/SessionRecording');

const getUserId = (req) => req.user?._id || req.user?.id;

const isAdmin = (req) => req.user?.role === 'admin';


// Check whether the logged-in user belongs to this session.
const isParticipant = (recording, userId) => {
  return (
    recording.mentor.toString() === userId.toString() ||
    recording.mentee.toString() === userId.toString()
  );
};


// 1. CREATE RECORDING REQUEST
exports.createRecordingRequest = async (req, res) => {
  try {
    const userId = getUserId(req);

    if (!userId || !mongoose.isValidObjectId(userId)) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }

    const {
      sessionId,
      mentorId,
      menteeId,
      sessionType
    } = req.body;

    if (!sessionId || !mentorId || !menteeId) {
      return res.status(400).json({
        success: false,
        message: 'Session ID, mentor ID and mentee ID are required.'
      });
    }

    if (
      !mongoose.isValidObjectId(mentorId) ||
      !mongoose.isValidObjectId(menteeId)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid mentor or mentee ID.'
      });
    }

    if (!['mentoring', 'counseling'].includes(sessionType || 'mentoring')) {
      return res.status(400).json({
        success: false,
        message: 'Invalid session type.'
      });
    }

    // Only the mentor or mentee belonging to the session
    // can request recording.
    if (
      userId.toString() !== mentorId.toString() &&
      userId.toString() !== menteeId.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: 'Only session participants can request recording.'
      });
    }

    const existing = await SessionRecording.findOne({
      sessionId,
      status: { $ne: 'deleted' }
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'A recording request already exists for this session.'
      });
    }

    const recording = await SessionRecording.create({
      sessionId,
      mentor: mentorId,
      mentee: menteeId,
      sessionType: sessionType || 'mentoring',
      createdBy: userId
    });

    return res.status(201).json({
      success: true,
      message: 'Recording request created. Both participants must provide consent.',
      data: recording
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to create recording request.',
      error: error.message
    });
  }
};


// 2. SUBMIT RECORDING CONSENT
exports.submitRecordingConsent = async (req, res) => {
  try {
    const userId = getUserId(req);
    const { id } = req.params;
    const { consentGiven } = req.body;

    if (!userId || !mongoose.isValidObjectId(userId)) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid recording ID.'
      });
    }

    if (typeof consentGiven !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'Consent must be true or false.'
      });
    }

    const recording = await SessionRecording.findById(id);

    if (!recording) {
      return res.status(404).json({
        success: false,
        message: 'Recording request not found.'
      });
    }

    if (!isParticipant(recording, userId)) {
      return res.status(403).json({
        success: false,
        message: 'You are not a participant in this session.'
      });
    }

    if (recording.status === 'deleted') {
      return res.status(400).json({
        success: false,
        message: 'This recording request is no longer active.'
      });
    }

    if (recording.status === 'recording' ||
        recording.status === 'processing' ||
        recording.status === 'available') {
      return res.status(400).json({
        success: false,
        message: 'Consent cannot be changed after recording has started.'
      });
    }

    const isMentor = recording.mentor.toString() === userId.toString();

    if (isMentor) {
      recording.consent.mentorConsent = consentGiven;
      recording.consent.mentorConsentAt = consentGiven
        ? new Date()
        : null;
    } else {
      recording.consent.menteeConsent = consentGiven;
      recording.consent.menteeConsentAt = consentGiven
        ? new Date()
        : null;
    }

    // Any withdrawal prevents recording from starting.
    if (!consentGiven) {
      recording.recordingEnabled = false;
      recording.status = 'pending-consent';
    }

    // Both participants must agree.
    if (
      recording.consent.mentorConsent &&
      recording.consent.menteeConsent
    ) {
      if (recording.sessionType === 'counseling') {
        recording.status = 'pending-consent';
      } else {
        recording.recordingEnabled = true;
        recording.status = 'ready';
      }
    }

    await recording.save();

    return res.status(200).json({
      success: true,
      message: consentGiven
        ? 'Consent recorded successfully.'
        : 'Consent withdrawn successfully.',
      data: {
        _id: recording._id,
        consent: recording.consent,
        recordingEnabled: recording.recordingEnabled,
        status: recording.status
      }
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
};


// 3. AUTHORIZE COUNSELING RECORDING
exports.approveCounselingRecording = async (req, res) => {
  try {
    if (!isAdmin(req)) {
      return res.status(403).json({
        success: false,
        message: 'Only an authorized administrator can approve this request.'
      });
    }

    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid recording ID.'
      });
    }

    const recording = await SessionRecording.findById(id);

    if (!recording) {
      return res.status(404).json({
        success: false,
        message: 'Recording request not found.'
      });
    }

    if (recording.sessionType !== 'counseling') {
      return res.status(400).json({
        success: false,
        message: 'This is not a counseling recording request.'
      });
    }

    if (
      !recording.consent.mentorConsent ||
      !recording.consent.menteeConsent
    ) {
      return res.status(400).json({
        success: false,
        message: 'Both participants must consent first.'
      });
    }

    recording.counselingRecordingApproved = true;
    recording.recordingEnabled = true;
    recording.status = 'ready';

    await recording.save();

    return res.status(200).json({
      success: true,
      message: 'Counseling recording authorized.',
      data: recording
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// 4. START RECORDING
exports.startRecording = async (req, res) => {
  try {
    const userId = getUserId(req);
    const { id } = req.params;

    if (!userId || !mongoose.isValidObjectId(userId)) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid recording ID.'
      });
    }

    const recording = await SessionRecording.findById(id);

    if (!recording) {
      return res.status(404).json({
        success: false,
        message: 'Recording request not found.'
      });
    }

    if (!isParticipant(recording, userId)) {
      return res.status(403).json({
        success: false,
        message: 'Only session participants can start recording.'
      });
    }

    if (!recording.recordingEnabled) {
      return res.status(400).json({
        success: false,
        message: 'Recording is not authorized.'
      });
    }

    if (recording.status !== 'ready') {
      return res.status(400).json({
        success: false,
        message: 'Recording is not ready to start.'
      });
    }

    recording.status = 'recording';
    recording.startedAt = new Date();

    await recording.save();

    return res.status(200).json({
      success: true,
      message: 'Recording session started.',
      data: {
        id: recording._id,
        status: recording.status,
        startedAt: recording.startedAt
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to start recording.',
      error: error.message
    });
  }
};


// 5. COMPLETE RECORDING
exports.completeRecording = async (req, res) => {
  try {
    const userId = getUserId(req);
    const { id } = req.params;

    if (!userId || !mongoose.isValidObjectId(userId)) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid recording ID.'
      });
    }

    const recording = await SessionRecording.findById(id);

    if (!recording) {
      return res.status(404).json({
        success: false,
        message: 'Recording not found.'
      });
    }

    if (!isParticipant(recording, userId)) {
      return res.status(403).json({
        success: false,
        message: 'Only session participants can complete recording.'
      });
    }

    if (recording.status !== 'recording') {
      return res.status(400).json({
        success: false,
        message: 'Recording is not currently active.'
      });
    }

    const { durationSeconds } = req.body;

    if (
      !Number.isFinite(durationSeconds) ||
      durationSeconds < 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'Valid recording duration is required.'
      });
    }

    recording.status = 'processing';
    recording.durationSeconds = durationSeconds;
    recording.completedAt = new Date();

    await recording.save();

    return res.status(200).json({
      success: true,
      message: 'Recording completed and is awaiting processing.',
      data: recording
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to complete recording.',
      error: error.message
    });
  }
};


// 6. GET MY RECORDINGS
exports.getMyRecordings = async (req, res) => {
  try {
    const userId = getUserId(req);

    if (!userId || !mongoose.isValidObjectId(userId)) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }

    const recordings = await SessionRecording.find({
      $or: [
        { mentor: userId },
        { mentee: userId }
      ]
    })
      .select('-storageKey')
      .populate('mentor', 'fullName email')
      .populate('mentee', 'fullName email')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: recordings.length,
      data: recordings
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve recordings.',
      error: error.message
    });
  }
};


// 7. DELETE RECORDING METADATA
exports.deleteRecording = async (req, res) => {
  try {
    const userId = getUserId(req);
    const { id } = req.params;

    if (!userId || !mongoose.isValidObjectId(userId)) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid recording ID.'
      });
    }

    const recording = await SessionRecording.findById(id);

    if (!recording) {
      return res.status(404).json({
        success: false,
        message: 'Recording not found.'
      });
    }

    if (
      !isParticipant(recording, userId) &&
      !isAdmin(req)
    ) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to delete this recording.'
      });
    }

    recording.recordingEnabled = false;
    recording.status = 'deleted';
    recording.storageKey = null;

    await recording.save();

    return res.status(200).json({
      success: true,
      message: 'Recording metadata marked as deleted.'
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to delete recording.',
      error: error.message
    });
  }
};
