const mongoose = require("mongoose");

// Institution-wide settings. There is a single document with key "global".
const helplineSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, maxlength: 120, required: true },
    phone: { type: String, trim: true, maxlength: 60, default: "" },
    note: { type: String, trim: true, maxlength: 200, default: "" },
  },
  { _id: false }
);

const systemSettingSchema = new mongoose.Schema(
  {
    key: { type: String, default: "global", unique: true },
    institutionName: { type: String, trim: true, maxlength: 160, default: "Riphah International University" },
    sessionLength: { type: Number, enum: [15, 20, 30, 45, 60], default: 30 },
    maxMentees: { type: Number, min: 1, max: 100, default: 8 },
    maxSessionsPerWeek: { type: Number, min: 1, max: 21, default: 3 },
    inactivityDays: { type: Number, min: 3, max: 90, default: 14 },
    loginInactivityDays: { type: Number, min: 3, max: 90, default: 21 },
    chatRetentionDays: { type: Number, min: 7, max: 730, default: 180 },
    maintenanceMode: { type: Boolean, default: false },
    helplines: { type: [helplineSchema], default: undefined },
  },
  { timestamps: true, collection: "systemsettings" }
);

module.exports =
  mongoose.models.SystemSetting || mongoose.model("SystemSetting", systemSettingSchema);
