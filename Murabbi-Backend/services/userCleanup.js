const mongoose = require("mongoose");
const User = require("../models/User");

// Lazily resolve models so this helper works even when a model file is
// not loaded by the current entry point.
const model = (name) => {
  try {
    return mongoose.model(name);
  } catch {
    return null;
  }
};

const deleteFrom = async (name, filter) => {
  const Model = model(name);
  if (Model) await Model.deleteMany(filter);
};

/**
 * Deletes a user together with the records that only make sense for that user,
 * and unassigns the user from any mentee who had them as a mentor.
 * Returns the deleted user document, or null if the user did not exist.
 */
const removeUserAndLinkedRecords = async (userId) => {
  // Make sure every model is registered before cleaning up.
  require("../models/Goal");
  require("../models/MentorSession");
  require("../models/Notification");
  require("../models/NotificationPreference");
  require("../models/PushSubscription");
  require("../models/CounselingRequest");
  require("../models/RiskSignal");
  require("../models/VolunteerRegistration");
  require("../models/Participation");

  const user = await User.findByIdAndDelete(userId);
  if (!user) return null;

  const id = user._id;

  await Promise.all([
    deleteFrom("Goal", { owner: id }),
    deleteFrom("MentorSession", { $or: [{ mentee: id }, { mentor: id }] }),
    deleteFrom("Notification", { recipient: id }),
    deleteFrom("NotificationPreference", { user: id }),
    deleteFrom("PushSubscription", { user: id }),
    deleteFrom("CounselingRequest", { student: id }),
    deleteFrom("RiskSignal", { student: id }),
    deleteFrom("VolunteerRegistration", { student: id }),
    deleteFrom("Participation", { student: id }),
    User.updateMany({ assignedMentor: id }, { $set: { assignedMentor: null } }),
  ]);

  const CounselingRequest = model("CounselingRequest");
  if (CounselingRequest) {
    await CounselingRequest.updateMany({ mentor: id }, { $set: { mentor: null } });
  }

  return user;
};

module.exports = { removeUserAndLinkedRecords };
