const mongoose = require("mongoose");

// One stored AI chat message for a signed-in user. The text is encrypted at
// rest (see services/chatCrypto). Messages expire automatically through a TTL
// index on expiresAt; saved messages have expiresAt set to null and are kept.
const chatMessageSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    agentType: { type: String, enum: ["AI_Mentor", "AI_Psychiatrist"], required: true },
    sender: { type: String, enum: ["user", "ai"], required: true },
    textEncrypted: { type: String, required: true },
    sentimentLevel: { type: String, default: "neutral" },
    saved: { type: Boolean, default: false },
    expiresAt: { type: Date, default: null },
  },
  { timestamps: true, collection: "chatmessages" }
);

chatMessageSchema.index({ user: 1, createdAt: 1 });
chatMessageSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports =
  mongoose.models.ChatMessage || mongoose.model("ChatMessage", chatMessageSchema);
