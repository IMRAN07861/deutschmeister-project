import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const gameModes = ["articles", "vocabulary", "scramble", "sentences", "detective", "match", "memory", "listening", "speed", "plurals", "cases"] as const;

const requestSchema = z.object({
  level: z.enum(["A1", "A2", "B1"]),
  mode: z.enum(gameModes),
  topic: z.string().trim().min(2).max(80),
  explanationLanguage: z.enum(["English", "German", "Telugu"]),
  avoid: z.array(z.string().max(220)).max(40).default([]),
});

const questionSchema = z.object({
  prompt: z.string().min(2).max(220),
  answer: z.string().min(1).max(180),
  options: z.array(z.string().min(1).max(180)).min(3).max(4),
  explanation: z.string().min(5).max(500),
  hint1: z.string().min(2).max(180),
  hint2: z.string().min(2).max(180),
  hint3: z.string().min(2).max(180),
  example: z.string().max(220).default(""),
});

// Accept a variable count from the provider first. We normalize to six below,
// rather than rejecting an otherwise useful response with a Zod length error.
const providerRoundSchema = z.object({
  title: z.string().min(3).max(100),
  instructions: z.string().min(5).max(220),
  questions: z.array(questionSchema).min(1).max(8),
});

export type AIGameQuestion = z.infer<typeof questionSchema>;
export type AIGameRound = { title: string; instructions: string; questions: AIGameQuestion[]; mode: (typeof gameModes)[number] };
type GameRequest = z.infer<typeof requestSchema>;

const modeRules: Record<(typeof gameModes)[number], string> = {
  articles: "Each prompt is a German noun without article. answer is der, die or das. options are exactly [der, die, das].",
  vocabulary: "prompt is an English meaning. answer is its German word. Give four distinct German options including answer.",
  scramble: "prompt is an English clue. answer is ONE German word without spaces or punctuation. Give four distinct German word options including answer.",
  sentences: "prompt is an English meaning. answer is a natural complete German sentence. Give four distinct complete German sentence options including answer.",
  detective: "prompt is a German sentence with exactly one clear grammar error. answer is the fully corrected sentence. Give four distinct corrected versions, exactly one correct.",
  match: "Create six distinct English-to-German vocabulary pairs. prompt is English, answer is German. All six prompts and answers must be unique. Give four plausible German options including answer.",
  memory: "Create six distinct English-to-German vocabulary pairs for memory cards. prompt is English, answer is German. All six prompts and answers must be unique. Give four plausible German options including answer.",
  listening: "prompt is a short natural German word or sentence to speak aloud. answer is its English meaning. Give four distinct English options including answer.",
  speed: "prompt is a short English meaning or quick grammar question. answer is the correct German word or phrase. Give four distinct plausible German options including answer.",
  plurals: "prompt is a German singular noun with article. answer is its correct plural form, normally without article. Give four distinct plausible plural forms including answer.",
  cases: "prompt is a German sentence with one blank and enough context to identify the correct case form. answer is the exact missing word or phrase. Give four distinct forms including answer.",
};

const levelRules: Record<GameRequest["level"], string> = {
  A1: "A1 beginner German: common daily words, simple present tense and basic grammar.",
  A2: "A2 German: everyday situations, Perfekt, modal verbs and common cases.",
  B1: "B1 German: varied vocabulary, subordinate clauses, opinions and practical contexts.",
};

function buildPrompt(data: GameRequest, repair = false) {
  return `Create a fresh German learning game round. Level ${data.level}: ${levelRules[data.level]} Mode ${data.mode}: ${modeRules[data.mode]} Topic: ${data.topic}. Write explanations in ${data.explanationLanguage}. Return EXACTLY SIX questions, no more and no fewer. Every question must have prompt, answer, options, explanation, hint1, hint2, hint3, example. Exactly 3 options for articles, exactly 4 for all other modes. Include the correct answer in options. Make prompts unique and answers unique for match/memory. Keep all text short. Avoid these prompts: ${JSON.stringify(data.avoid)}. ${repair ? "IMPORTANT: Your previous response had an invalid number of questions. Count carefully and return exactly SIX complete question objects." : ""} Return ONLY JSON: {"title":"...","instructions":"...","questions":[{"prompt":"...","answer":"...","options":["...","...","...","..."],"explanation":"...","hint1":"...","hint2":"...","hint3":"...","example":""}]}`;
}

function validateRound(round: AIGameRound) {
  const prompts = round.questions.map((q) => q.prompt.trim().toLocaleLowerCase());
  const answers = round.questions.map((q) => q.answer.trim().toLocaleLowerCase());
  if (new Set(prompts).size !== prompts.length) throw new Error("AI repeated a question prompt. A fresh set is required.");
  if ((round.mode === "match" || round.mode === "memory") && new Set(answers).size !== answers.length) {
    throw new Error("AI repeated a matching answer. A fresh set is required.");
  }
  for (let i = 0; i < round.questions.length; i++) {
    const q = round.questions[i];
    const options = q.options.map((option) => option.trim().toLocaleLowerCase());
    const expectedCount = round.mode === "articles" ? 3 : 4;
    if (options.length !== expectedCount || new Set(options).size !== options.length || !options.includes(q.answer.trim().toLocaleLowerCase())) {
      throw new Error(`Question ${i + 1} has invalid choices after normalization.`);
    }
  }
}

function parseRound(text: string, mode: GameRequest["mode"]): AIGameRound {
  const clean = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  const parsed = providerRoundSchema.parse(JSON.parse(clean));
  if (parsed.questions.length < 6) throw new Error(`AI returned ${parsed.questions.length} questions instead of six`);
  const questions = parsed.questions.slice(0, 6);

  // Normalize imperfect AI distractors without inventing question content:
  // use the other AI-generated answers from this same round as distractors.
  const answerPool = [...new Set(questions.map((q) => q.answer.trim()).filter(Boolean))];
  const normalized = questions.map((q, index) => {
    const answer = q.answer.trim();
    if (mode === "articles") {
      return { ...q, prompt: q.prompt.trim(), answer, options: ["der", "die", "das"] };
    }
    const unique = [...new Map(q.options.map((value) => [value.trim().toLocaleLowerCase(), value.trim()])).values()]
      .filter(Boolean);
    if (!unique.some((value) => value.toLocaleLowerCase() === answer.toLocaleLowerCase())) unique.unshift(answer);
    for (const candidate of answerPool) {
      if (unique.length >= 4) break;
      if (candidate.toLocaleLowerCase() !== answer.toLocaleLowerCase() && !unique.some((value) => value.toLocaleLowerCase() === candidate.toLocaleLowerCase())) unique.push(candidate);
    }
    // Do not silently invent distractors if the AI supplied too little usable content.
    const choices = unique.slice(0, 4);
    if (!choices.some((value) => value.toLocaleLowerCase() === answer.toLocaleLowerCase())) choices[0] = answer;
    return { ...q, prompt: q.prompt.trim(), answer, options: choices };
  });

  const round: AIGameRound = { ...parsed, questions: normalized, mode };
  validateRound(round);
  return round;
}

async function generateWithGroq(prompt: string, repair = false): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY is not configured");
  const model = process.env.GROQ_GAMES_MODEL || process.env.GROQ_MODEL || "openai/gpt-oss-20b";
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    signal: AbortSignal.timeout(15000),
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: "You create German language game data. Return one valid JSON object only. Do not use Markdown, comments, trailing commas, or text outside JSON." },
        { role: "user", content: repair ? `${prompt}\nYour previous response could not be used. Return exactly six complete question objects. Check every comma, quote and bracket. Output only valid JSON.` : prompt },
      ],
      temperature: 0.45,
      max_tokens: 3200,
      ...(model.startsWith("openai/gpt-oss-") ? { reasoning_effort: "low" } : {}),
    }),
  });
  if (!response.ok) {
    const raw = await response.text();
    let detail = raw;
    try {
      const parsed = JSON.parse(raw);
      const err = parsed?.error;
      const failed = typeof err?.failed_generation === "string"
        ? err.failed_generation
        : err?.failed_generation ? JSON.stringify(err.failed_generation) : "";
      detail = [err?.message, failed].filter(Boolean).join(" | ") || raw;
    } catch { /* keep raw provider response */ }
    throw new Error(`Groq ${response.status}: ${detail.slice(0, 420)}`);
  }
  const payload = await response.json();
  const content = payload?.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) throw new Error("Groq returned an empty response");
  return content;
}

async function generateWithGemini(prompt: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not configured");
  const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    signal: AbortSignal.timeout(20000),
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: "application/json", maxOutputTokens: 2200, thinkingConfig: { thinkingLevel: "LOW" } },
    }),
  });
  if (!response.ok) throw new Error(`Gemini ${response.status}: ${(await response.text()).slice(0, 180)}`);
  const payload = await response.json();
  const content = (payload?.candidates?.[0]?.content?.parts ?? []).map((part: { text?: unknown }) => typeof part.text === "string" ? part.text : "").join("").trim();
  if (!content) throw new Error("Gemini returned an empty response");
  return content;
}

async function tryGroq(data: GameRequest): Promise<AIGameRound> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const raw = await generateWithGroq(buildPrompt(data, attempt === 1), attempt === 1);
      return parseRound(raw, data.mode);
    } catch (error) {
      lastError = error;
      const message = error instanceof Error ? error.message : "Groq generation failed";
      // Retry once only for incomplete/invalid AI content, not for quota or network errors.
      if (attempt === 0 && /returned \d+ questions|repeated a question|repeated a matching answer|invalid choices|json|schema|json_validate_failed/i.test(message)) continue;
      throw error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("Groq could not create a valid round");
}

export const generateAIGameRound = createServerFn({ method: "POST" })
  .validator((input: unknown) => requestSchema.parse(input))
  .handler(async ({ data }): Promise<AIGameRound> => {
    const errors: string[] = [];
    if (process.env.GROQ_API_KEY) {
      try { return await tryGroq(data); }
      catch (error) { errors.push(error instanceof Error ? error.message : "Groq generation failed"); }
    } else errors.push("GROQ_API_KEY is not configured");

    if (process.env.GEMINI_API_KEY) {
      try {
        const raw = await generateWithGemini(buildPrompt(data));
        return parseRound(raw, data.mode);
      } catch (error) { errors.push(error instanceof Error ? error.message : "Gemini generation failed"); }
    } else errors.push("GEMINI_API_KEY is not configured");

    throw new Error(`AI game generation failed. Groq: ${errors[0] ?? "unavailable"}. Backup: ${errors[1] ?? "not available"}. Please try again.`);
  });
