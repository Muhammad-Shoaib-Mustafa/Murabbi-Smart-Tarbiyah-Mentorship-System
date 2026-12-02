const express = require("express");
const router = express.Router();

const { protect, authorize } = require("../middleware/authMiddleware");
const { getSettings, updateSettings } = require("../services/systemSettings");

// Public subset: institution name, maintenance flag and crisis helplines.
// The AI Psychiatrist shows the helplines to visitors too.
router.get("/public", async (req, res) => {
  try {
    const settings = await getSettings();
    return res.json({
      success: true,
      settings: {
        institutionName: settings.institutionName,
        maintenanceMode: settings.maintenanceMode,
        helplines: settings.helplines,
        maxSessionsPerWeek: settings.maxSessionsPerWeek,
        chatRetentionDays: settings.chatRetentionDays,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Unable to load settings." });
  }
});

router.get("/", protect, authorize("admin"), async (req, res) => {
  try {
    return res.json({ success: true, settings: await getSettings({ fresh: true }) });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Unable to load settings." });
  }
});

router.put("/", protect, authorize("admin"), async (req, res) => {
  try {
    const settings = await updateSettings(req.body || {});
    return res.json({ success: true, message: "System settings saved.", settings });
  } catch (error) {
    const status = error.name === "ValidationError" || /must be/.test(error.message) ? 400 : 500;
    return res.status(status).json({ success: false, message: status === 400 ? error.message : "Unable to save settings." });
  }
});

module.exports = router;
