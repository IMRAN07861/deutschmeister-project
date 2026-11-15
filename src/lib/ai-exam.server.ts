import OpenAI from "openai";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getExamBlueprint } from "@/lib/exam-blueprints";

const levelSchema = z.enum(["A1", "A2", "B1", "B2"]);
const examSchema = z.enum(["goethe", "osd"]);
const partSchema = z.enum(["Lesen", "Hören", "Schreiben", "Sprechen"]);
const languageSchema = z.enum(["English", "German", "Telugu"]);

const taskSchema = z.object({
  title: z.string().min(3).max(120),
  instructions: z.string().min(5).max(1200),
  timeLimitMinutes: z.number().int().min(1).max(90),
  passage: z.string().max(3000).optional(),
  audioScript: z.string().max(2500).optional(),
  questions: z.array(z.object({
    question: z.string().min(5).max(300),
    options: z.array(z.string().min(1).max(180)).length(4),
    answerIndex: z.number().int().min(0).max(3),
    explanation: z.string().min(4).max(900),
    optionExplanations: z.array(z.string().min(3).max(350)).length(4),
  })).max(8).optional(),
  writingPrompt: z.string().max(1200).optional(),
  requiredPoints: z.preprocess((value) => Array.isArray(value) ? value.map((item) => String(item)) : value, z.array(z.string().max(200)).max(8).optional()),
  speakingPrompts: z.array(z.string().min(3).max(500)).max(6).optional(),
  sampleAnswer: z.string().max(1800).optional(),
}).superRefine((v, ctx) => {
  if (v.questions && v.questions.length < 3) ctx.addIssue({ code: "custom", message: "At least three questions are required." });
});

const evaluationSchema = z.object({
  score: z.number().min(0).max(100),
  result: z.enum(["strong", "developing", "needs_practice"]),
  summary: z.string().min(5).max(1000),
  strengths: z.array(z.string().min(2).max(240)).max(5),
  improvements: z.array(z.string().min(2).max(240)).max(6),
  corrections: z.array(z.object({ original: z.string().max(300), corrected: z.string().max(300), reason: z.string().max(400) })).max(8),
  improvedAnswer: z.string().max(1800),
  criterionFeedback: z.array(z.object({ criterion: z.string().min(2).max(100), score: z.number().min(0).max(100), feedback: z.string().min(3).max(600) })).min(4).max(8),
  requiredPointFeedback: z.array(z.object({ point: z.string().min(2).max(240), status: z.enum(["met", "partial", "missed", "missing"]).transform((value) => value === "missing" ? "missed" : value), evidence: z.string().max(500), explanation: z.string().min(3).max(500) })).max(10).default([]),
  learningNotes: z.array(z.string().min(3).max(500)).max(8).default([]),
});

export type ExamTask = z.infer<typeof taskSchema>;
export type ExamEvaluation = z.infer<typeof evaluationSchema>;

function getClient() {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY is missing from the server environment.");
  return new OpenAI({ apiKey, baseURL: "https://api.groq.com/openai/v1" });
}

function parseJson(raw: string): unknown {
  const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try { return JSON.parse(cleaned); } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) return JSON.parse(cleaned.slice(start, end + 1));
    throw new Error("The AI did not return valid JSON.");
  }
}

async function askForJson(prompt: string, maxTokens = 3000): Promise<unknown> {
  const client = getClient();
  const model = process.env.GROQ_MODEL || "openai/gpt-oss-20b";
  try {
    const response = await client.chat.completions.create({
      model,
      messages: [
        { role: "system", content: "You are an expert German language examiner. Your entire response must be exactly one valid JSON object. Do not use markdown, code fences, comments, or text before or after the JSON. Use double quotes for every key and string. Do not include trailing commas. Follow the requested fields exactly and keep the output compact." },
        { role: "user", content: prompt },
      ],
      max_completion_tokens: maxTokens,
    });
    const content = response.choices?.[0]?.message?.content;
    if (typeof content === "string" && content.trim()) return parseJson(content);
    throw new Error(`The model returned no content (finish reason: ${response.choices?.[0]?.finish_reason ?? "unknown"}).`);
  } catch (error) {
    const status = typeof error === "object" && error && "status" in error ? Number((error as { status?: unknown }).status) : 0;
    const message = error instanceof Error ? error.message : "Unknown model response error.";
    if (status === 429 || /rate limit|tokens per minute|TPM/i.test(message)) {
      throw new Error("Groq is temporarily rate-limiting requests. Please wait about 20 seconds before trying again. The exam task has not been lost.");
    }
    const detail = error && typeof error === "object" && "error" in error
      ? (error as { error?: { failed_generation?: unknown; message?: unknown } }).error
      : undefined;
    const failedGeneration = typeof detail?.failed_generation === "string" ? detail.failed_generation : "";
    const apiDetail = failedGeneration ? ` Model detail: ${failedGeneration.slice(0, 1200)}` : "";
    throw new Error(`Exam AI generation failed: ${message}${apiDetail}`);
  }
}

const generateSchema = z.object({ exam: examSchema, level: levelSchema, part: partSchema, explanationLanguage: languageSchema, variation: z.string().min(1).max(120).optional(), mode: z.enum(["practice", "mock"]).optional(), writingType: z.enum(["formal", "informal"]).optional() });
export const generateExamTask = createServerFn({ method: "POST" })
  .validator((input: unknown) => generateSchema.parse(input))
  .handler(async ({ data }): Promise<ExamTask> => {
    const profile = getExamBlueprint(data.exam, data.level).skills[data.part];
    const variation = data.variation ?? `${data.exam}-${data.level}-${data.part}-${Date.now()}`;
    const mode = data.mode ?? "practice";
    const levelText: Record<z.infer<typeof levelSchema>, string> = {
      A1: "very simple everyday German, short sentences, familiar vocabulary, CEFR A1",
      A2: "simple connected everyday German, common past tense and basic subordinate clauses, CEFR A2",
      B1: "independent communication, opinions, reasons, connected texts and varied everyday topics, CEFR B1",
      B2: "upper-intermediate German, nuanced arguments, abstract and professional topics, complex sentence structures, CEFR B2",
    };
    const examText = data.exam === "goethe" ? "Goethe-Zertifikat" : "ÖSD Zertifikat";
    const taskTypes = profile.tasks;
    const format = profile.format;
    const writingStyle = data.part === "Schreiben"
      ? (mode === "mock"
        ? `Follow the published adult writing task profile exactly. Include every required written product as numbered subtasks; do not turn the whole section into one generic email.`
        : `Practice focus requested: ${data.writingType ?? "informal"} email/message where this is compatible with the official task profile. Do not replace official task types such as forms, opinion texts or professional messages with an email.`)
      : "";
    const partInstructions: Record<z.infer<typeof partSchema>, string> = {
      Lesen: `Create an original reading section based on this published adult task profile: ${taskTypes}. Provide a natural German passage and exactly 5 comprehension questions for this digital practice sample. The questions must test global, selective and detailed understanding at ${data.level}.`,
      Hören: `Create an original listening section based on this published adult task profile: ${taskTypes}. Put the spoken German script in audioScript and exactly 5 comprehension questions for this digital practice sample. Test global, selective and detailed understanding. Do not reveal the transcript in learner-facing instructions.`,
      Schreiben: `Create an original writing section based on this published adult task profile: ${taskTypes}. The official section duration is ${profile.minutes} minutes. Provide all writing tasks required by the profile as numbered subtasks in writingPrompt, with separate requirements in requiredPoints. ${writingStyle} Do not include multiple-choice questions.`,
      Sprechen: `Create an original speaking section based on this published adult task profile: ${taskTypes}. Provide 3-4 speakingPrompts that cover the listed oral task types. Add 3-5 descriptive requiredPoints. Do not include multiple-choice questions.`,
    };
    const prompt = `Create ORIGINAL German exam practice material, not copied from a real paper. Provider: ${examText}. Level: ${data.level}. Skill: ${data.part}. Mode: ${mode}. Level standard: ${levelText[data.level]}. Provider-specific official adult format: ${format}. Required task profile: ${taskTypes}. Variation key: ${variation}. The task must be genuinely suitable for the selected provider, level and skill. Never reuse a generic picnic invitation unless it is truly appropriate to the profile. A1 uses short familiar everyday language; A2 uses routine everyday situations and connected simple messages; B1 requires independent communication, reasons and opinions; B2 requires detailed arguments and broader social/professional topics. ${partInstructions[data.part]}
Return compact valid JSON. Always include title (string), instructions (string) and timeLimitMinutes (number). Required fields for this skill: ${data.part === "Lesen" ? "passage (non-empty string) and questions (array of exactly 5 question objects)" : data.part === "Hören" ? "audioScript (non-empty string) and questions (array of exactly 5 question objects)" : data.part === "Schreiben" ? "writingPrompt (non-empty string) and requiredPoints (array of descriptive strings)" : "speakingPrompts (array of 3 or 4 non-empty strings) and requiredPoints (array of descriptive strings)"}. Each question object must contain question (string), options (exactly 4 strings), answerIndex (integer 0–3), explanation (string), optionExplanations (exactly 4 strings). requiredPoints must contain strings, never numbers. Include passage only for Lesen; audioScript only for Hören; questions only for Lesen/Hören; writingPrompt only for Schreiben; speakingPrompts only for Sprechen; sampleAnswer is optional. Do not omit any required field and do not return null or empty strings for required fields. Make every answer unambiguous and correct. Learner-facing instructions/explanations in ${data.explanationLanguage}; exercise content in natural German. For Lesen/Hören, exactly 5 questions for this AI-generated sample. For Schreiben/Sprechen, no questions array. JSON only.`;
    let lastError = "Invalid generated task.";
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const raw = await askForJson(prompt + (attempt ? `\nValidation correction: ${lastError}. Return corrected compact JSON.` : ""), 2600);
        const task = taskSchema.parse(raw);
        const missingFields: string[] = [];
        if (data.part === "Lesen") {
          if (!task.passage?.trim()) missingFields.push("passage");
          if (task.questions?.length !== 5) missingFields.push("questions (exactly 5)");
        }
        if (data.part === "Hören") {
          if (!task.audioScript?.trim()) missingFields.push("audioScript");
          if (task.questions?.length !== 5) missingFields.push("questions (exactly 5)");
        }
        if (data.part === "Schreiben" && !task.writingPrompt?.trim()) missingFields.push("writingPrompt");
        if (data.part === "Sprechen" && !task.speakingPrompts?.length) missingFields.push("speakingPrompts");
        if (missingFields.length) {
          lastError = `For ${data.part}, the response is missing: ${missingFields.join(", ")}. Return every required field for this skill.`;
          continue;
        }
        if ((data.part === "Schreiben" || data.part === "Sprechen") && task.questions?.length) {
          lastError = "Writing and speaking sections must not contain multiple-choice questions.";
          continue;
        }
        if (task.questions?.some((q) => new Set(q.options.map((o) => o.trim().toLowerCase())).size !== 4)) {
          lastError = "A question contained duplicate answer options.";
          continue;
        }
        return task;
      } catch (error) {
        lastError = error instanceof Error ? error.message : "Invalid task.";
        if (/rate limit|temporarily rate-limiting/i.test(lastError)) throw error;
      }
    }
    throw new Error(`The exam task could not be generated after two attempts. ${lastError}`);
  });

const evaluateRequestSchema = z.object({
  exam: examSchema,
  level: levelSchema,
  part: z.enum(["Schreiben", "Sprechen"]),
  prompt: z.string().min(5).max(1500),
  requiredPoints: z.array(z.string().max(240)).max(10).optional(),
  response: z.string().min(5).max(5000),
  explanationLanguage: languageSchema,
});
export const evaluateExamResponse = createServerFn({ method: "POST" })
  .validator((input: unknown) => evaluateRequestSchema.parse(input))
  .handler(async ({ data }): Promise<ExamEvaluation> => {
    const prompt = `Assess this learner's original practice response for ${data.exam === "goethe" ? "Goethe-Zertifikat" : "ÖSD"} ${data.level}, skill ${data.part}. Task: ${data.prompt}\nRequired points: ${JSON.stringify(data.requiredPoints ?? [])}\nLearner response: ${data.response}\nGive a fair CEFR-appropriate formative score from 0 to 100. For Schreiben assess task completion, coherence, vocabulary, grammar, spelling, register and organisation. For Sprechen assess task completion, relevance, clarity, vocabulary, grammar, interaction/communicative effectiveness; do not claim to assess pronunciation from a text transcript. Check EVERY required point separately and mark it met, partial or missed. For each point quote evidence from the learner response or say no evidence was found, then explain what is missing and how to add it. Do not invent errors: corrections must quote exact learner text. For every correction explain the grammar/vocabulary rule in learner-friendly steps, including the corrected form and a short example where useful. Explain feedback in ${data.explanationLanguage}, but keep German examples in German. Include criterionFeedback with a separate criterion, score (0-100) and detailed feedback for each assessment area; requiredPointFeedback for every required point; learningNotes with actionable mini-lessons. Return JSON only with: score, result (strong/developing/needs_practice), summary, strengths, improvements, corrections (original/corrected/reason), improvedAnswer, criterionFeedback, requiredPointFeedback, learningNotes. If no correction is needed, return an empty corrections array. Keep improvedAnswer at the learner's level and preserve their intended meaning.`;
    return evaluationSchema.parse(await askForJson(prompt, 3000));
  });
