// Lightweight lexicon-based sentiment analysis for English and Roman Urdu.
// It mirrors the on-device preview in the frontend so the server can raise
// risk alerts even when the browser that sent the message is closed.

const LEXICON = {
  distress: [
    "suicide", "suicidal", "kill myself", "end my life", "want to die",
    "self harm", "self-harm", "hurt myself", "no reason to live",
    "khudkushi", "marna chahta", "marna chahti", "jeena nahi"
  ],
  stress: [
    "stress", "stressed", "anxious", "anxiety", "panic", "overwhelmed",
    "depressed", "depression", "hopeless", "worthless", "lonely", "alone",
    "crying", "cry", "exhausted", "burnout", "can't cope", "cant cope",
    "failing", "worried", "scared", "pareshan", "udas", "tension",
    "ghabrahat", "mayoos", "thak gaya", "thak gayi", "akela", "akeli", "dar lag"
  ],
  positive: [
    "happy", "great", "thanks", "thank you", "excited", "motivated",
    "confident", "grateful", "better", "alhamdulillah", "shukriya", "khush",
    "achha", "acha", "mashallah"
  ]
};

const escape = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const matches = (text, words) =>
  words.filter((word) =>
    new RegExp(`(^|[^a-z])${escape(word)}([^a-z]|$)`).test(text)
  );

/**
 * Returns { level, hits } where level is one of
 * "distress", "stress", "positive" or "neutral".
 */
const analyzeSentiment = (input = "") => {
  const text = String(input).toLowerCase();

  const distress = matches(text, LEXICON.distress);
  if (distress.length) return { level: "distress", hits: distress };

  const negatedPositive =
    /(not|never|no|n't)\s+(\w+\s+)?(happy|good|great|better|fine|okay)/.test(text);
  const stress = matches(text, LEXICON.stress);
  if (stress.length || negatedPositive) return { level: "stress", hits: stress };

  const positive = matches(text, LEXICON.positive);
  if (positive.length) return { level: "positive", hits: positive };

  return { level: "neutral", hits: [] };
};

module.exports = { analyzeSentiment, LEXICON };
