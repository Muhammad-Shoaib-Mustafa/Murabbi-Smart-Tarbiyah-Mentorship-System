const SystemSetting = require("../models/SystemSetting");

// Defaults used until an administrator saves settings. Helplines are shown
// in the AI Psychiatrist crisis panel; institutions should replace them with
// their own counseling office details.
const DEFAULT_HELPLINES = [
  { name: "Emergency (Police)", phone: "15", note: "Immediate danger" },
  { name: "Rescue / Ambulance", phone: "1122", note: "Medical emergency" },
  { name: "Umang mental health helpline", phone: "0311 7786264", note: "Free, confidential support" },
  { name: "University counseling office", phone: "", note: "Ask your mentor or student affairs for the office hours" },
];

const EDITABLE = [
  "institutionName",
  "sessionLength",
  "maxMentees",
  "maxSessionsPerWeek",
  "inactivityDays",
  "loginInactivityDays",
  "chatRetentionDays",
  "maintenanceMode",
  "helplines",
];

const CACHE_MS = 15 * 1000;
let cache = null;
let cachedAt = 0;

const toPlain = (doc) => {
  const data = doc && doc.toObject ? doc.toObject() : { ...(doc || {}) };
  const defaults = new SystemSetting().toObject();
  const merged = { ...defaults, ...data };
  delete merged._id;
  delete merged.__v;
  if (!Array.isArray(merged.helplines) || merged.helplines.length === 0) {
    merged.helplines = DEFAULT_HELPLINES;
  }
  return merged;
};

async function getSettings({ fresh = false } = {}) {
  if (!fresh && cache && Date.now() - cachedAt < CACHE_MS) return cache;
  const doc = await SystemSetting.findOne({ key: "global" }).lean();
  cache = toPlain(doc);
  cachedAt = Date.now();
  return cache;
}

async function updateSettings(body = {}) {
  const update = {};
  for (const field of EDITABLE) {
    if (body[field] !== undefined) update[field] = body[field];
  }
  if (update.helplines !== undefined) {
    if (!Array.isArray(update.helplines)) throw new Error("Helplines must be a list.");
    update.helplines = update.helplines
      .filter((item) => item && String(item.name || "").trim())
      .slice(0, 10)
      .map((item) => ({
        name: String(item.name).trim(),
        phone: String(item.phone || "").trim(),
        note: String(item.note || "").trim(),
      }));
  }
  const doc = await SystemSetting.findOneAndUpdate(
    { key: "global" },
    { $set: update, $setOnInsert: { key: "global" } },
    { new: true, upsert: true, runValidators: true }
  );
  cache = toPlain(doc);
  cachedAt = Date.now();
  return cache;
}

function clearSettingsCache() {
  cache = null;
}

module.exports = { getSettings, updateSettings, clearSettingsCache, DEFAULT_HELPLINES };
