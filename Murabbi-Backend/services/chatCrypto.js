const crypto = require("crypto");

// AES-256-GCM encryption for stored AI chat messages. The key comes from
// CHAT_ENCRYPTION_KEY (any long secret) and falls back to JWT_SECRET so the
// feature works out of the box. Changing the key makes older chats unreadable.
const getKey = () => {
  const secret = process.env.CHAT_ENCRYPTION_KEY || process.env.JWT_SECRET;
  if (!secret) throw new Error("CHAT_ENCRYPTION_KEY or JWT_SECRET must be set to store chats.");
  return crypto.createHash("sha256").update(`murabbi-chat:${secret}`).digest();
};

function encryptText(plain) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getKey(), iv);
  const data = Buffer.concat([cipher.update(String(plain), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [iv, tag, data].map((part) => part.toString("base64")).join(".");
}

function decryptText(payload) {
  try {
    const [iv, tag, data] = String(payload).split(".").map((part) => Buffer.from(part, "base64"));
    const decipher = crypto.createDecipheriv("aes-256-gcm", getKey(), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}

module.exports = { encryptText, decryptText };
