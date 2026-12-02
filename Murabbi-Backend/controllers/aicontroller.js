const { analyzeSentiment } = require("../services/sentiment");
const { raiseRiskSignal } = require("../services/riskSignals");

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

    // 4. Gemini configuration
    const apiKey = process.env.GEMINI_API_KEY;
    const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";

    if (!apiKey) {
      return res.status(503).json({
        success: false,
        sentiment: { level: sentiment.level },
        riskAlertRaised,
        message: "The AI assistant is not configured on this server yet. Ask the administrator to set GEMINI_API_KEY."
      });
    }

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


    // 6. Prepare conversation history in Gemini Interactions API format
    const safeHistory = Array.isArray(history)
      ? history
          .filter(item =>
            item &&
            ["user", "model"].includes(item.role) &&
            typeof item.text === "string" &&
            item.text.trim()
          )
          .slice(-12)
          .map(item => ({
            type: item.role === "user" ? "user_input" : "model_output",
            content: [
              {
                type: "text",
                text: item.text.slice(0, 4000)
              }
            ]
          }))
      : [];

    // 7. Add current user message
    const conversationInput = [
      ...safeHistory,
      {
        type: "user_input",
        content: [
          {
            type: "text",
            text: String(message).trim()
          }
        ]
      }
    ];

    // 8. Call Gemini Interactions API
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/interactions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          model,
          system_instruction: systemPrompt,
          input: conversationInput,
          store: false,
          generation_config: {
            temperature: 0.75,
            max_output_tokens: 1200
          }
        })
      }
    );


    const data = await response.json();

    // 9. Handle API errors
    if (!response.ok) {
      console.error("Gemini API Error:", {
        status: response.status,
        error: data.error || data
      });

      const errorMessage =
        data.error?.message || "";

      const temporaryError =
        [429, 500, 502, 503, 504, 529].includes(response.status) ||
        /overloaded|high demand|temporarily unavailable/i.test(
          errorMessage
        );

      return res.status(temporaryError ? 503 : 502).json({
        success: false,
        retryable: temporaryError,
        message: temporaryError
          ? "AI is currently busy. Please try again shortly."
          : "AI service could not generate a response."
      });
    }

    // 10. Extract response
    const reply =
      data.output_text ||
      (data.steps || [])
        .filter(step => step.type === "model_output")
        .flatMap(step => step.content || [])
        .filter(item => item.type === "text")
        .map(item => item.text || "")
        .join("")
        .trim();

    if (!reply) {
      return res.status(502).json({
        success: false,
        message: "AI could not generate a response."
      });
    }

    // 11. Return response
    return res.status(200).json({
      success: true,
      reply,
      agentType: selectedAgent,
      sentiment: { level: sentiment.level },
      riskAlertRaised
    });

  } catch (error) {
    console.error("Gemini Chat Error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong while communicating with AI."
    });
  }
};

module.exports = {
  chatWithAI
};
