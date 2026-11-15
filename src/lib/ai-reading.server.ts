import OpenAI from "openai";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const requestSchema = z.object({
  level: z.enum(["A1", "A2", "B1"]),
  topic: z.string().trim().min(2).max(80),
  explanationLanguage: z.enum(["English", "German", "Telugu"]),
});

const readingSchema = z.object({
  title: z.string().min(3).max(100),
  passage: z.string().min(80).max(1800),
  translation: z.string().min(40).max(2400),
  vocabulary: z.array(z.object({
    word: z.string().min(1).max(50),
    meaning: z.string().min(1).max(100),
    example: z.string().min(1).max(180),
  })).min(4).max(7),
  questions: z.array(z.object({
    question: z.string().min(5).max(220),
    options: z.array(z.string().min(1).max(120)).length(4),
    answerIndex: z.number().int().min(0).max(3),
    explanation: z.string().min(5).max(500),
  })).length(5),
});

export type AIReading = z.infer<typeof readingSchema>;

function getClient() {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY is missing. Add it to your server environment variables.");
  return new OpenAI({ apiKey, baseURL: "https://api.groq.com/openai/v1" });
}

function parseJson(text: string): unknown {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  return JSON.parse(cleaned);
}

function validateReading(data: AIReading) {
  const normalized = data.questions.map((item) => item.options.map((option) => option.trim().toLocaleLowerCase()));
  const hasDuplicateOptions = normalized.some((options) => new Set(options).size !== options.length);
  const hasRepeatedQuestions = new Set(data.questions.map((item) => item.question.trim().toLocaleLowerCase())).size !== 5;
  return !hasDuplicateOptions && !hasRepeatedQuestions;
}

export const generateAIReading = createServerFn({ method: "POST" })
  .validator((input: unknown) => requestSchema.parse(input))
  .handler(async ({ data }): Promise<AIReading> => {
    const client = getClient();
    const levelGuidance = {
      A1: "Use very common everyday words, short simple sentences, present tense, and about 80-120 German words.",
      A2: "Use familiar everyday topics, connected sentences, some Perfekt and simple subordinate clauses, and about 120-160 German words.",
      B1: "Use connected paragraphs, varied vocabulary, opinions or reasons where suitable, and about 160-220 German words.",
    }[data.level];

    const instructions = `You are a careful German-as-a-foreign-language reading teacher. Create one original reading exercise. Target level: ${data.level}. ${levelGuidance}
The topic is: ${data.topic}.
Write the passage in natural, correct German. Create exactly five questions whose answers are clearly supported by the passage. Each question must have exactly four distinct options and exactly one unambiguously correct answer. answerIndex is zero-based. Explanations must state the evidence from the passage and explain the correct answer in ${data.explanationLanguage}. Provide a faithful full translation in ${data.explanationLanguage}. Provide 4-7 useful vocabulary items with accurate meanings in ${data.explanationLanguage} and an example sentence copied or adapted from the passage.
Before responding, check that the passage matches the requested level, all German is grammatical, every question is answerable from the passage, all distractors are incorrect, and answerIndex points to the correct option. If uncertain, rewrite the item. Return ONLY valid JSON with this exact shape: {"title":"...","passage":"...","translation":"...","vocabulary":[{"word":"...","meaning":"...","example":"..."}],"questions":[{"question":"...","options":["...","...","...","..."],"answerIndex":0,"explanation":"..."}]}`;

    let lastError = "The generated exercise did not pass validation.";
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const response = await client.responses.create({
        model: process.env.GROQ_MODEL || "openai/gpt-oss-20b",
        instructions: attempt === 0 ? instructions : `${instructions}\nYour previous response failed this validation: ${lastError}. Generate a fresh corrected exercise.`,
        input: "Generate the reading exercise now.",
        max_output_tokens: 2200,
        store: false,
      });
      try {
        const parsed = readingSchema.parse(parseJson(response.output_text));
        if (validateReading(parsed)) return parsed;
        lastError = "There were duplicate options or repeated questions.";
      } catch (error) {
        lastError = error instanceof Error ? error.message : "Invalid JSON or exercise structure.";
      }
    }
    throw new Error("The AI could not create a reliable reading exercise. Please try generating another passage.");
  });
