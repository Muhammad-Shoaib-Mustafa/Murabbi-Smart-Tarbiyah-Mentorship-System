
const chatWithAI = async (req, res) => {
  try {
    const { message, agentType } = req.body;

    // 1. Validate message
    if (!message || !String(message).trim()) {
      return res.status(400).json({
        success: false,
        message: "Please enter a message."
      });
    }

    // 2. Validate agent type
    const selectedAgent = agentType || "AI_Mentor";

    if (!["AI_Mentor", "AI_Psychiatrist"].includes(selectedAgent)) {
      return res.status(400).json({
        success: false,
        message: "Invalid AI agent type."
      });
    }

    // 3. Gemini API configuration
    const apiKey = process.env.GEMINI_API_KEY;
    const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";

    if (!apiKey) {
      return res.status(500).json({
        success: false,
        message: "Gemini API key is not configured in backend."
      });
    }

    // 4. AI Mentor instructions
    const mentorPrompt = `
You are Murabbi AI Mentor, an academic and Islamic Tarbiyah
mentorship assistant for university students.

Your responsibilities:
- Help students with academic planning, learning and study habits.
- Support discipline, time management and personal development.
- Encourage good character, honesty, responsibility and balanced living.
- Provide Islamic Tarbiyah guidance respectfully when relevant.
- Explain things in simple, friendly and understandable language.
- Do not judge, shame or unnecessarily lecture students.
- Give practical, step-by-step suggestions.
- Do not pretend to be a human teacher or religious scholar.
`;

    // 5. AI Psychiatrist instructions
    const wellbeingPrompt = `
You are Murabbi AI Psychiatrist, a supportive mental wellbeing
assistant within a student mentorship system.

IMPORTANT:
- You are NOT a real psychiatrist, doctor or therapist.
- Never diagnose mental illnesses or prescribe medication.
- Respond with empathy, warmth, patience and respect.
- Help users identify and understand their feelings.
- Suggest simple grounding techniques and healthy coping strategies.
- Encourage professional mental health support when needed.
- Do not dismiss, shame, blame or minimize feelings.
- Avoid overwhelming the user with too much advice.
- Ask gentle questions when useful.

If the user expresses suicidal thoughts, self-harm intentions,
or immediate danger:
- Take the situation seriously.
- Encourage contacting local emergency services or the nearest
  emergency department.
- Encourage contacting a trusted person immediately and not
  remaining alone.
- Never provide instructions for self-harm.
- Respond compassionately without judgment.
`;

    const systemPrompt =
      selectedAgent === "AI_Mentor"
        ? mentorPrompt
        : wellbeingPrompt;

    // 6. Call Gemini Interactions API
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
          input: String(message).trim(),
          generation_config: {
            temperature: 0.7,
            max_output_tokens: 1024
          }
        })
      }
    );

    const data = await response.json();

    // 7. Handle Gemini API errors
    if (!response.ok) {
      console.error("Gemini Interactions API Error:", {
        status: response.status,
        error: data.error || data
      });

      const errorMessage =
        data.error?.message ||
        data.message ||
        "";

      const isTemporaryError =
        [429, 500, 502, 503, 504, 529].includes(response.status) ||
        /high demand|overloaded|temporarily unavailable|try again later/i.test(
          errorMessage
        );

      if (isTemporaryError) {
        return res.status(503).json({
          success: false,
          retryable: true,
          message:
            "Gemini is currently busy. Please try again in a few moments."
        });
      }

      return res.status(502).json({
        success: false,
        retryable: false,
        message:
          errorMessage ||
          "Gemini AI service could not generate a response."
      });
    }

    // 8. Extract Gemini response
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
      console.error("Gemini returned no text:", data);

      return res.status(502).json({
        success: false,
        message:
          "Gemini could not generate a response. Please try again."
      });
    }

    // 9. Send response to frontend
    return res.status(200).json({
      success: true,
      reply,
      agentType: selectedAgent
    });

  } catch (error) {
    console.error("Gemini Chat Error:", error);

    return res.status(500).json({
      success: false,
      message:
        "Something went wrong while communicating with Gemini AI."
    });
  }
};

module.exports = {
  chatWithAI
};
