
const mongoose = require("mongoose");
const MentorSession = require("../models/MentorSession");
const User = require("../models/User");

// Allowed session durations
const ALLOWED_DURATIONS = [30, 45, 60];

// Check whether a date is valid
const isValidDate = (value) => {
  const date = new Date(value);
  return !Number.isNaN(date.getTime());
};

// Calculate session end time
const calculateEndTime = (startAt, durationMinutes) => {
  return new Date(
    new Date(startAt).getTime() + durationMinutes * 60 * 1000
  );
};

// Check for overlapping sessions for the same mentor
const hasOverlappingSession = async (
  mentorId,
  startAt,
  endAt,
  excludeSessionId = null
) => {
  const query = {
    mentor: mentorId,
    status: { $in: ["pending", "confirmed"] },
    startAt: { $lt: endAt },
    endAt: { $gt: startAt }
  };

  if (excludeSessionId) {
    query._id = { $ne: excludeSessionId };
  }

  return MentorSession.exists(query);
};

// Get a session only if it belongs to the logged-in user
const getUserSession = async (sessionId, user) => {
  if (!mongoose.Types.ObjectId.isValid(sessionId)) {
    return null;
  }

  const query = { _id: sessionId };

  if (user.role === "mentor") {
    query.mentor = user._id;
  } else if (user.role === "mentee") {
    query.mentee = user._id;
  } else {
    return null;
  }

  return MentorSession.findOne(query)
    .populate("mentee", "fullName email department semester rollNo")
    .populate("mentor", "fullName email department");
};

// 1. MENTEE: Book a session with assigned mentor
const bookSession = async (req, res, next) => {
  try {
    const {
      topic,
      description = "",
      startAt,
      durationMinutes = 30,
      mode = "online"
    } = req.body;

    if (!topic || !topic.trim()) {
      return res.status(400).json({
        success: false,
        message: "Session topic is required."
      });
    }

    if (!startAt || !isValidDate(startAt)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid session date and time."
      });
    }

    if (!ALLOWED_DURATIONS.includes(Number(durationMinutes))) {
      return res.status(400).json({
        success: false,
        message: "Duration must be 30, 45, or 60 minutes."
      });
    }

    if (!["online", "in-person"].includes(mode)) {
      return res.status(400).json({
        success: false,
        message: "Session mode must be online or in-person."
      });
    }

    const mentee = await User.findById(req.user._id);

    if (!mentee || !mentee.isActive) {
      return res.status(403).json({
        success: false,
        message: "Your account is inactive or unavailable."
      });
    }

    if (!mentee.assignedMentor) {
      return res.status(400).json({
        success: false,
        message: "You do not have an assigned mentor yet."
      });
    }

    const mentor = await User.findOne({
      _id: mentee.assignedMentor,
      role: "mentor",
      isActive: true
    });

    if (!mentor) {
      return res.status(404).json({
        success: false,
        message: "Your assigned mentor is unavailable."
      });
    }

    const sessionStart = new Date(startAt);

    if (sessionStart <= new Date()) {
      return res.status(400).json({
        success: false,
        message: "Please select a future date and time."
      });
    }

    const duration = Number(durationMinutes);
    const sessionEnd = calculateEndTime(sessionStart, duration);

    const overlapping = await hasOverlappingSession(
      mentor._id,
      sessionStart,
      sessionEnd
    );

    if (overlapping) {
      return res.status(409).json({
        success: false,
        message: "Your mentor already has a session during this time. Please choose another time."
      });
    }

    const session = await MentorSession.create({
      mentee: mentee._id,
      mentor: mentor._id,
      topic: topic.trim(),
      description: description.trim(),
      startAt: sessionStart,
      endAt: sessionEnd,
      durationMinutes: duration,
      mode,
      status: "pending"
    });

    const populatedSession = await MentorSession.findById(session._id)
      .populate("mentee", "fullName email department semester rollNo")
      .populate("mentor", "fullName email department");

    return res.status(201).json({
      success: true,
      message: "Session booking request submitted successfully.",
      session: populatedSession
    });
  } catch (error) {
    next(error);
  }
};

// 2. MENTOR / MENTEE: Get own sessions
const getMySessions = async (req, res, next) => {
  try {
    const {
      status,
      page = 1,
      limit = 10
    } = req.query;

    const pageNumber = Math.max(parseInt(page, 10) || 1, 1);
    const pageSize = Math.min(
      Math.max(parseInt(limit, 10) || 10, 1),
      50
    );

    const query = {};

    if (req.user.role === "mentor") {
      query.mentor = req.user._id;
    } else if (req.user.role === "mentee") {
      query.mentee = req.user._id;
    } else {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to view sessions."
      });
    }

    if (status) {
      const allowedStatuses = [
        "pending",
        "confirmed",
        "completed",
        "cancelled"
      ];

      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid session status."
        });
      }

      query.status = status;
    }

    const total = await MentorSession.countDocuments(query);

    const sessions = await MentorSession.find(query)
      .populate("mentee", "fullName email department semester rollNo")
      .populate("mentor", "fullName email department")
      .sort({ startAt: -1 })
      .skip((pageNumber - 1) * pageSize)
      .limit(pageSize);

    return res.status(200).json({
      success: true,
      total,
      page: pageNumber,
      pages: Math.ceil(total / pageSize),
      sessions
    });
  } catch (error) {
    next(error);
  }
};

// 3. MENTOR / MENTEE: Get one session
const getSessionById = async (req, res, next) => {
  try {
    const session = await getUserSession(req.params.id, req.user);

    if (!session) {
      return res.status(404).json({
        success: false,
        message: "Session not found or you are not authorized to view it."
      });
    }

    return res.status(200).json({
      success: true,
      session
    });
  } catch (error) {
    next(error);
  }
};

// 4. MENTEE: Reschedule own session
const rescheduleSession = async (req, res, next) => {
  try {
    const { startAt, durationMinutes } = req.body;

    if (!startAt || !isValidDate(startAt)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid new date and time."
      });
    }

    const session = await MentorSession.findOne({
      _id: req.params.id,
      mentee: req.user._id
    });

    if (!session) {
      return res.status(404).json({
        success: false,
        message: "Session not found."
      });
    }

    if (!["pending", "confirmed"].includes(session.status)) {
      return res.status(400).json({
        success: false,
        message: "Only pending or confirmed sessions can be rescheduled."
      });
    }

    const newStartAt = new Date(startAt);
    const newDuration = durationMinutes === undefined
      ? session.durationMinutes
      : Number(durationMinutes);

    if (!ALLOWED_DURATIONS.includes(newDuration)) {
      return res.status(400).json({
        success: false,
        message: "Duration must be 30, 45, or 60 minutes."
      });
    }

    if (newStartAt <= new Date()) {
      return res.status(400).json({
        success: false,
        message: "Please select a future date and time."
      });
    }

    const newEndAt = calculateEndTime(newStartAt, newDuration);

    const overlapping = await hasOverlappingSession(
      session.mentor,
      newStartAt,
      newEndAt,
      session._id
    );

    if (overlapping) {
      return res.status(409).json({
        success: false,
        message: "Your mentor already has another session during this time."
      });
    }

    session.rescheduleHistory.push({
      previousStartAt: session.startAt,
      previousEndAt: session.endAt,
      newStartAt,
      newEndAt,
      changedBy: req.user._id,
      changedAt: new Date()
    });

    session.startAt = newStartAt;
    session.endAt = newEndAt;
    session.durationMinutes = newDuration;

    // Mentor must confirm the new requested time again
    session.status = "pending";

    await session.save();

    return res.status(200).json({
      success: true,
      message: "Session rescheduled. It is now pending mentor confirmation.",
      session
    });
  } catch (error) {
    next(error);
  }
};

// 5. MENTOR: Confirm a booking
const confirmSession = async (req, res, next) => {
  try {
    const session = await MentorSession.findOne({
      _id: req.params.id,
      mentor: req.user._id
    });

    if (!session) {
      return res.status(404).json({
        success: false,
        message: "Session not found."
      });
    }

    if (session.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: "Only pending sessions can be confirmed."
      });
    }

    session.status = "confirmed";
    await session.save();

    return res.status(200).json({
      success: true,
      message: "Session confirmed successfully.",
      session
    });
  } catch (error) {
    next(error);
  }
};

// 6. MENTOR: Mark a session as completed
const completeSession = async (req, res, next) => {
  try {
    const session = await MentorSession.findOne({
      _id: req.params.id,
      mentor: req.user._id
    });

    if (!session) {
      return res.status(404).json({
        success: false,
        message: "Session not found."
      });
    }

    if (session.status !== "confirmed") {
      return res.status(400).json({
        success: false,
        message: "Only confirmed sessions can be marked as completed."
      });
    }

    // Prevent completing a session before its scheduled end time
    if (new Date() < session.endAt) {
      return res.status(400).json({
        success: false,
        message: "A session cannot be completed before its scheduled end time."
      });
    }

    session.status = "completed";
    session.completedAt = new Date();

    await session.save();

    return res.status(200).json({
      success: true,
      message: "Session marked as completed.",
      session
    });
  } catch (error) {
    next(error);
  }
};

// 7. MENTOR / MENTEE: Cancel a session
const cancelSession = async (req, res, next) => {
  try {
    const { cancellationReason = "" } = req.body;

    const query = { _id: req.params.id };

    if (req.user.role === "mentor") {
      query.mentor = req.user._id;
    } else if (req.user.role === "mentee") {
      query.mentee = req.user._id;
    } else {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to cancel this session."
      });
    }

    const session = await MentorSession.findOne(query);

    if (!session) {
      return res.status(404).json({
        success: false,
        message: "Session not found."
      });
    }

    if (!["pending", "confirmed"].includes(session.status)) {
      return res.status(400).json({
        success: false,
        message: "This session can no longer be cancelled."
      });
    }

    session.status = "cancelled";
    session.cancellationReason = cancellationReason.trim();

    await session.save();

    return res.status(200).json({
      success: true,
      message: "Session cancelled successfully.",
      session
    });
  } catch (error) {
    next(error);
  }
};

// 8. MENTOR: Add notes to a session
const addMentorNotes = async (req, res, next) => {
  try {
    const { mentorNotes } = req.body;

    if (typeof mentorNotes !== "string" || !mentorNotes.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide session notes."
      });
    }

    const session = await MentorSession.findOne({
      _id: req.params.id,
      mentor: req.user._id
    });

    if (!session) {
      return res.status(404).json({
        success: false,
        message: "Session not found."
      });
    }

    if (!["confirmed", "completed"].includes(session.status)) {
      return res.status(400).json({
        success: false,
        message: "Notes can only be added to confirmed or completed sessions."
      });
    }

    session.mentorNotes = mentorNotes.trim();
    await session.save();

    return res.status(200).json({
      success: true,
      message: "Mentor notes saved successfully.",
      session
    });
  } catch (error) {
    next(error);
  }
};

// 9. MENTEE: Submit feedback and rating
const addMenteeFeedback = async (req, res, next) => {
  try {
    const { feedback = "", rating } = req.body;

    if (
      typeof feedback !== "string" ||
      (!feedback.trim() && rating === undefined)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide feedback or a rating."
      });
    }

    if (
      rating !== undefined &&
      (!Number.isInteger(Number(rating)) ||
        Number(rating) < 1 ||
        Number(rating) > 5)
    ) {
      return res.status(400).json({
        success: false,
        message: "Rating must be a whole number from 1 to 5."
      });
    }

    const session = await MentorSession.findOne({
      _id: req.params.id,
      mentee: req.user._id
    });

    if (!session) {
      return res.status(404).json({
        success: false,
        message: "Session not found."
      });
    }

    if (session.status !== "completed") {
      return res.status(400).json({
        success: false,
        message: "Feedback can only be submitted after session completion."
      });
    }

    session.feedback = feedback.trim();

    if (rating !== undefined) {
      session.rating = Number(rating);
    }

    await session.save();

    return res.status(200).json({
      success: true,
      message: "Your feedback has been saved successfully.",
      session
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  bookSession,
  getMySessions,
  getSessionById,
  rescheduleSession,
  confirmSession,
  completeSession,
  cancelSession,
  addMentorNotes,
  addMenteeFeedback
};
