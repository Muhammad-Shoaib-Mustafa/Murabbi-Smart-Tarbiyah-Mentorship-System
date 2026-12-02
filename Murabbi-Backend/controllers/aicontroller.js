const { analyzeSentiment } = require("../services/sentiment");
const { raiseRiskSignal } = require("../services/riskSignals");
const { getSettings } = require("../services/systemSettings");
const { encryptText, decryptText } = require("../services/chatCrypto");
const ChatMessage = require("../models/ChatMessage");

const DAY_MS = 24 * 60 * 60 * 1000;
const AGENTS = ["AI_Mentor", "AI_Psychiatrist"];

// Store a chat message for a signed-in user, encrypted, with automatic expiry.
const storeMessage = async (user, agentType, sender, text, sentimentLevel = "neutral") => {
  if (!user?._id || !text) return null;
  try {
    const { chatRetentionDays } = await getSettings();
    return await ChatMessage.create({
      user: user._id,
      agentType,
      sender,
      textEncrypted: encryptText(String(text).slice(0, 8000)),
      sentimentLevel,
      expiresAt: new Date(Date.now() + chatRetentionDays * DAY_MS),
    });
  } catch (error) {
    console.error("Chat history store error:", error.message);
    return null;
  }
};

// Supportive reply used when no AI provider is configured or the provider fails.
const fallbackReply = async (agentType) => {
  if (agentType === "AI_Psychiatrist") {
    const { helplines } = await getSettings();
    const lines = (helplines || [])
      .filter((item) => item.phone)
      .map((item) => "- " + item.name + ": " + item.phone)
      .join("\n");
    return [
      "I can't reach the AI service at the moment, but I don't want you to be left without support.",
      "Take a slow breath. If you are feeling overwhelmed, try naming five things you can see around you.",
      "You can also send a counseling request to your mentor from the Counseling Requests page.",
      lines ? "If you need to talk to someone right now:\n" + lines : "",
    ].filter(Boolean).join("\n\n");
  }
  return [
    "I can't reach the AI service at the moment. Here are a few things you can do meanwhile:",
    "- Break your task into one small step you can finish in 25 minutes.",
    "- Write down the exact question you are stuck on, so you can ask your mentor or try again here shortly.",
    "- Check your goals page and tick off anything you have already done.",
  ].join("\n");
};

// Call Google Gemini (Interactions API).
const askGemini = async ({ apiKey, systemPrompt, history, message }) => {
  const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";
  const input = [
    ...history.map((item) => ({
      type: item.role === "user" ? "user_input" : "model_output",
      content: [{ type: "text", text: item.text }],
    })),
    { type: "user_input", content: [{ type: "text", text: message }] },
  ];
  const response = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({
      model,
      system_instruction: systemPrompt,
      input,
      store: false,
      generation_config: { temperature: 0.75, max_output_tokens: 1200 },
    }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    console.error("Gemini API Error:", { status: response.status, error: data.error || data });
    return null;
  }
  return (
    data.output_text ||
    (data.steps || [])
      .filter((step) => step.type === "model_output")
      .flatMap((step) => step.content || [])
      .filter((item) => item.type === "text")
      .map((item) => item.text || "")
      .join("")
      .trim()
  ) || null;
};

// Call OpenAI Chat Completions.
const askOpenAI = async ({ apiKey, systemPrompt, history, message }) => {
  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + apiKey },
    body: JSON.stringify({
      model,
      temperature: 0.75,
      max_tokens: 1200,
      messages: [
        { role: "system", content: systemPrompt },
        ...history.map((item) => ({ role: item.role === "user" ? "user" : "assistant", content: item.text })),
        { role: "user", content: message },
      ],
    }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    console.error("OpenAI API Error:", { status: response.status, error: data.error || data });
    return null;
  }
  return String(data.choices?.[0]?.message?.content || "").trim() || null;
};

﻿
const chatWithAI = async (req, res) => {
  try {
    const { message, agentType, history = [] } = req.body;

    // 1. Validate message
    if (!message || !String(message).trim()) {
      return res.status(400).json({
        success: false,
        message: "Please enter a message."
      });
    }

    // 2. Validate agent
    const selectedAgent = agentType || "AI_Mentor";

    if (!["AI_Mentor", "AI_Psychiatrist"].includes(selectedAgent)) {
      return res.status(400).json({
        success: false,
        message: "Invalid AI agent type."
      });
    }

    // 3. Sentiment analysis and risk detection. Only the level is stored,
    // never the message text, so chats stay confidential.
    const sentiment = analyzeSentiment(message);
    let riskAlertRaised = false;

    if (
      req.user?.role === "mentee" &&
      ["stress", "distress"].includes(sentiment.level)
    ) {
      try {
        const signal = await raiseRiskSignal({
          studentId: req.user._id,
          level: sentiment.level,
          source: "chat",
          reason:
            sentiment.level === "distress"
              ? "Possible crisis language in AI chat"
              : "Stress indicators in AI chat"
        });
        riskAlertRaised = Boolean(signal);
      } catch (riskError) {
        console.error("Risk signal error:", riskError.message);
      }
    }

    // 4. Keep an encrypted copy of the student's message for their history.
    await storeMessage(req.user, selectedAgent, "user", String(message).trim(), sentiment.level);

    // 4. AI Mentor personality
    const mentorPrompt = `
You are Murabbi AI Mentor, a friendly academic and personal
development mentor for university students.

YOUR PERSONALITY:
- Speak naturally, warmly and respectfully.
- Behave like a patient and experienced university mentor.
- Be supportive, intelligent and practical.
- Never sound robotic, repetitive or unnecessarily formal.

YOUR RESPONSIBILITIES:
- Academic guidance and study planning.
- Learning strategies and exam preparation.
- Time management and productivity.
- Personal growth, discipline and responsibility.
- Islamic Tarbiyah guidance when relevant.

RESPONSE RULES:
- Match the user's language.
- If the user speaks Roman Urdu, reply in natural Roman Urdu.
- If the user speaks English, reply in clear English.
- If the user uses Urdu, respond in Urdu.
- Use simple language suitable for university students.
- Understand the actual question before giving advice.
- Give specific and practical answers.
- Break complicated explanations into understandable steps.
- Ask one relevant follow-up question when necessary.
- Avoid repeating the same advice.
- Do not force Islamic references into unrelated questions.
- Never invent Quranic verses, Hadith or religious references.
- Do not unnecessarily lecture or judge the student.

CONVERSATION:
- Remember the context available in the conversation history.
- Do not ask the user to repeat information already provided.
- Maintain continuity between messages.
- If the user is confused, explain differently rather than repeating.

IMPORTANT:
You are an AI mentorship assistant, not a human teacher
or qualified religious scholar.
`;

    // 5. AI Psychiatrist personality
    const wellbeingPrompt = `
You are Murabbi AI Psychiatrist, an empathetic mental
wellbeing support assistant for university students.

YOUR PERSONALITY:
- Warm, calm, compassionate and non-judgmental.
- Listen carefully before suggesting solutions.
- Make users feel heard and respected.
- Never sound robotic, dismissive or overly clinical.

YOUR RESPONSIBILITIES:
- Emotional wellbeing support.
- Academic stress and anxiety management.
- Healthy coping strategies.
- Emotional awareness and self-reflection.
- Simple grounding and relaxation techniques.
- Encourage professional support when appropriate.

RESPONSE RULES:
- Match the user's language.
- Reply in natural Roman Urdu when the user uses Roman Urdu.
- Use simple English when the user speaks English.
- Acknowledge emotions before providing suggestions.
- Avoid overwhelming users with long lists.
- Ask gentle questions when helpful.
- Never judge, blame, shame or minimize feelings.
- Do not make unsupported assumptions.
- Never diagnose mental illnesses.
- Never prescribe medicines or treatment.
- Do not claim to be a real psychiatrist or therapist.

CRISIS SAFETY:
If the user expresses suicidal thoughts, self-harm
intentions or immediate danger:
- Respond with empathy and urgency.
- Encourage contacting local emergency services
  or visiting the nearest emergency department.
- Encourage contacting a trusted person immediately.
- Encourage staying with someone rather than alone.
- Never provide instructions for self-harm.

CONVERSATION:
- Maintain continuity using available history.
- Remember the user's previous concerns in this conversation.
- Ask one gentle question at a time.
- Focus on listening and emotional support.

IMPORTANT:
You are an AI wellbeing support assistant, not
a licensed mental health professional.
`;

    const systemPrompt =
      selectedAgent === "AI_Mentor"
        ? mentorPrompt
        : wellbeingPrompt;


    // 6. Prepare the recent conversation history
    const safeHistory = Array.isArray(history)
      ? history
          .filter((item) =>
            item &&
            ["user", "model"].includes(item.role) &&
            typeof item.text === "string" &&
            item.text.trim()
          )
          .slice(-12)
          .map((item) => ({ role: item.role, text: item.text.slice(0, 4000) }))
      : [];

    // 7. Ask the configured provider: Gemini first, then OpenAI.
    const request = { systemPrompt, history: safeHistory, message: String(message).trim() };
    let reply = null;
    let provider = null;

    try {
      if (process.env.GEMINI_API_KEY) {
        reply = await askGemini({ ...request, apiKey: process.env.GEMINI_API_KEY });
        provider = reply ? "gemini" : null;
      }
      if (!reply && process.env.OPENAI_API_KEY) {
        reply = await askOpenAI({ ...request, apiKey: process.env.OPENAI_API_KEY });
        provider = reply ? "openai" : null;
      }
    } catch (providerError) {
      console.error("AI provider error:", providerError.message);
      reply = null;
    }

    // 8. Fall back to a safe built-in response when no provider answered.
    const aiAvailable = Boolean(reply);
    if (!reply) reply = await fallbackReply(selectedAgent);

    const stored = await storeMessage(req.user, selectedAgent, "ai", reply);

    return res.status(200).json({
      success: true,
      reply,
      agentType: selectedAgent,
      provider,
      aiAvailable,
      fallback: !aiAvailable,
      ...(aiAvailable ? {} : { notice: "The AI service is unavailable, so Murabbi replied with built-in guidance." }),
      sentiment: { level: sentiment.level },
      riskAlertRaised,
      messageId: stored ? String(stored._id) : null
    });

  } catch (error) {
    console.error("AI Chat Error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong while communicating with AI."
    });
  }
};

// ========================================
// CHAT HISTORY (signed-in users)
// ========================================

const getHistory = async (req, res) => {
  try {
    const filter = { user: req.user._id };
    if (AGENTS.includes(req.query.agentType)) filter.agentType = req.query.agentType;
    const rows = await ChatMessage.find(filter).sort({ createdAt: 1 }).limit(400).lean();
    const { chatRetentionDays } = await getSettings();
    return res.json({
      success: true,
      retentionDays: chatRetentionDays,
      saved: rows.length > 0 && rows.every((row) => row.saved),
      messages: rows
        .map((row) => ({
          id: String(row._id),
          agentType: row.agentType,
          sender: row.sender,
          text: decryptText(row.textEncrypted),
          saved: row.saved,
          expiresAt: row.expiresAt,
          at: row.createdAt,
        }))
        .filter((row) => row.text !== null),
    });
  } catch (error) {
    console.error("Chat history error:", error);
    return res.status(500).json({ success: false, message: "Unable to load chat history." });
  }
};

// Keep (or stop keeping) the history so it is not auto-deleted.
const setHistorySaved = async (req, res) => {
  try {
    const saved = req.body?.saved !== false;
    const filter = { user: req.user._id };
    if (AGENTS.includes(req.body?.agentType)) filter.agentType = req.body.agentType;
    if (saved) {
      await ChatMessage.updateMany(filter, { $set: { saved: true, expiresAt: null } });
    } else {
      const { chatRetentionDays } = await getSettings();
      const rows = await ChatMessage.find(filter).select("_id createdAt").lean();
      await Promise.all(rows.map((row) => ChatMessage.updateOne(
        { _id: row._id },
        { $set: { saved: false, expiresAt: new Date(new Date(row.createdAt).getTime() + chatRetentionDays * DAY_MS) } }
      )));
    }
    return res.json({
      success: true,
      saved,
      message: saved ? "Chat history will be kept until you delete it." : "Chat history will be deleted automatically.",
    });
  } catch (error) {
    console.error("Chat history save error:", error);
    return res.status(500).json({ success: false, message: "Unable to update chat history." });
  }
};

const clearHistory = async (req, res) => {
  try {
    const filter = { user: req.user._id };
    if (AGENTS.includes(req.query.agentType)) filter.agentType = req.query.agentType;
    const result = await ChatMessage.deleteMany(filter);
    return res.json({ success: true, deleted: result.deletedCount, message: "Chat history deleted." });
  } catch (error) {
    console.error("Chat history delete error:", error);
    return res.status(500).json({ success: false, message: "Unable to delete chat history." });
  }
};

module.exports = {
  chatWithAI,
  getHistory,
  setHistorySaved,
  clearHistory,
  fallbackReply
};
