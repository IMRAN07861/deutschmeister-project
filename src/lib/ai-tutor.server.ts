// import OpenAI from "openai";
// import { createServerFn } from "@tanstack/react-start";
// import { z } from "zod";

// const chatSchema = z.object({
//   level: z.enum(["A1", "A2", "B1", "B2", "C1"]),
//   explanationLanguage: z.enum(["English", "German", "Telugu"]),
//   messages: z.array(
//     z.object({
//       role: z.enum(["user", "assistant"]),
//       content: z.string().trim().min(1).max(4000),
//     }),
//   ).min(1).max(20),
// });

// const SYSTEM_INSTRUCTIONS = `
// You are DeutschMeister, a patient and encouraging German-language tutor.
// Teach German at the learner's selected CEFR level. Keep explanations clear and
// appropriately simple. The learner may ask in English, German, or Telugu.
// Use the requested explanation language for explanations, but keep German examples
// in German and translate them when useful.

// When correcting German:
// 1. Show the corrected sentence.
// 2. Briefly identify each important grammar or spelling mistake.
// 3. Explain why the correction is needed.
// 4. Give one simple additional example.
// Do not claim a learner is correct when their German is incorrect.
// For exam practice, create realistic practice questions but do not claim they are
// official Goethe or ÖSD exam questions. Be supportive, not overly flattering.
// `;

// export const askGermanTutor = createServerFn({ method: "POST" })
//   .validator((input: unknown) => chatSchema.parse(input))
//   .handler(async ({ data }) => {
//     const apiKey = process.env.GROQ_API_KEY;
//     if (!apiKey) {
//       throw new Error(
//         "AI tutor is not configured. Add GROQ_API_KEY to your local .env file and restart the server.",
//       );
//     }

//     const client = new OpenAI({
//   apiKey,
//   baseURL: "https://api.groq.com/openai/v1",
// });
//     const response = await client.responses.create({
//       model: process.env.GROQ_MODEL || "openai/gpt-oss-20b",
//       instructions:
//         `${SYSTEM_INSTRUCTIONS}\nLearner level: ${data.level}.\n` +
//         `Explanation language: ${data.explanationLanguage}.`,
//       input: data.messages.map((message) => ({
//         role: message.role,
//         content: message.content,
//       })),
//       max_output_tokens: 900,
//       store: false,
//     });

//     return { answer: response.output_text };
//   });



import OpenAI from "openai";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const chatSchema = z.object({
  level: z.enum(["A1", "A2", "B1", "B2", "C1"]),
  explanationLanguage: z.enum(["English", "German", "Telugu"]),
  messages: z.array(
    z.object({
      role: z.enum(["user", "assistant"]),
      content: z.string().trim().min(1).max(4000),
    }),
  ).min(1).max(20),
});

const writingSchema = z.object({
  level: z.enum(["A1", "A2", "B1", "B2", "C1"]),
  explanationLanguage: z.enum(["English", "German", "Telugu"]),
  task: z.string().trim().min(1).max(2000),
  answer: z.string().trim().min(1).max(8000),
  minimumWords: z.number().int().min(1).max(2000),
});

const speakingSchema = z.object({
  level: z.enum(["A1", "A2", "B1"]),
  explanationLanguage: z.enum(["English", "German", "Telugu"]),
  topic: z.string().trim().min(1).max(120),
  messages: z.array(
    z.object({
      role: z.enum(["user", "assistant"]),
      content: z.string().trim().min(1).max(2000),
    }),
  ).min(1).max(16),
});

const SYSTEM_INSTRUCTIONS = `
You are DeutschMeister, a patient and encouraging German-language tutor.
Teach German at the learner's selected CEFR level. Keep explanations clear and
appropriately simple. The learner may ask in English, German, or Telugu.
Use the requested explanation language for explanations, but keep German examples
in German and translate them when useful.

When correcting German:
1. Show the corrected sentence.
2. Briefly identify each important grammar or spelling mistake.
3. Explain why the correction is needed.
4. Give one simple additional example.
Do not claim a learner is correct when their German is incorrect.
For exam practice, create realistic practice questions but do not claim they are
official Goethe or ÖSD exam questions. Be supportive, not overly flattering.
`;

function getGroqClient() {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    throw new Error(
      "AI tutor is not configured. Add GROQ_API_KEY to your local .env file and restart the server.",
    );
  }

  return new OpenAI({
    apiKey,
    baseURL: "https://api.groq.com/openai/v1",
  });
}

// GENERAL AI GERMAN TUTOR

export const askGermanTutor = createServerFn({ method: "POST" })
  .validator((input: unknown) => chatSchema.parse(input))
  .handler(async ({ data }) => {
    const client = getGroqClient();

    const response = await client.responses.create({
      model: process.env.GROQ_MODEL || "openai/gpt-oss-20b",
      instructions:
        `${SYSTEM_INSTRUCTIONS}\nLearner level: ${data.level}.\n` +
        `Explanation language: ${data.explanationLanguage}.`,
      input: data.messages.map((message) => ({
        role: message.role,
        content: message.content,
      })),
      max_output_tokens: 900,
      store: false,
    });

    return { answer: response.output_text };
  });

// AI WRITING EVALUATOR

export const evaluateGermanWriting = createServerFn({ method: "POST" })
  .validator((input: unknown) => writingSchema.parse(input))
  .handler(async ({ data }) => {
    const client = getGroqClient();

    const wordCount = data.answer
      .trim()
      .split(/\s+/)
      .filter(Boolean).length;

    const minimumReached = wordCount >= data.minimumWords;

    const instructions = `
You are the German writing examiner and teacher for DeutschMeister.

Evaluate the learner's writing at CEFR level ${data.level}.
Explain all feedback in ${data.explanationLanguage}.

This is a practice task, NOT an official Goethe or ÖSD examination.
Never claim that your score is an official exam result or guarantee a pass.

WRITING TASK:
${data.task}

WORD COUNT INFORMATION:
Actual submitted word count: ${wordCount}
Minimum required words: ${data.minimumWords}
Minimum reached: ${minimumReached ? "YES" : "NO"}

IMPORTANT WORD COUNT RULES:
1. The actual submitted word count is ${wordCount}.
2. If the minimum is reached, explicitly say that it is reached.
3. NEVER say the answer is too short if ${minimumReached} is true.
4. Word count and task completion are separate evaluation criteria.
5. Repeated words and meaningless characters may count toward the
   technical word count, but they do not count as meaningful task content.
6. Do not confuse a lack of meaningful information with insufficient word count.

EVALUATION CRITERIA:

1. TASK COMPLETION
- Identify every point requested in the task.
- Check whether the learner actually addressed each point.
- Clearly list completed and missing information.
- Do not assume information that the learner did not provide.

2. GRAMMAR
- Check verb conjugation, articles, gender, cases, prepositions,
  sentence structure and word order.
- Identify genuine mistakes only.
- Explain corrections at the learner's level.

3. VOCABULARY
- Check whether words are appropriate and meaningful.
- Identify repeated phrases and irrelevant vocabulary.
- Do not expect advanced vocabulary from A1 learners.

4. SPELLING AND PUNCTUATION
- Identify actual spelling and punctuation mistakes.
- Do not invent errors.

5. ORGANIZATION AND TONE
- Check sentence flow, paragraph structure and appropriate
  formal or informal language.

6. MEANINGFUL CONTENT
- Random characters, meaningless text and repeated phrases
  must not receive credit as meaningful information.
- A repeated sentence does not fulfil multiple different
  requirements in a writing task.
- A correct German phrase can still be irrelevant to the task.
- Distinguish correct German from successful task completion.

SCORING:
Give an indicative practice score out of 10.

Consider:
- Task completion.
- Grammar.
- Vocabulary.
- Spelling and punctuation.
- Organization and appropriate tone.

Do not give a high score simply because the word count is sufficient.
Do not give a low score merely because an A1 learner uses simple sentences.
Give a fair score and explain the reasons for deductions.
Do not invent mistakes to justify a lower score.

MODEL ANSWER QUALITY CHECK:
- Write grammatically correct German.
- Check verb conjugations and sentence structure.
- Check articles, gender, accusative and dative cases.
- Use natural expressions appropriate to the selected level.
- Do not mark a correct alternative expression as incorrect.
- Cover every requested task point.
- Never request a learner's full home address or other unnecessary private details.

USE THIS EXACT MARKDOWN STRUCTURE:

## Practice score
Score: X/10

## Word count
Actual count: ${wordCount}
Minimum required: ${data.minimumWords}

Clearly state whether the minimum word count was reached.
Do not contradict the supplied word count.

## Overall feedback
Give an honest and encouraging summary of the answer.

## Task completion
List each requested point.
Mark it as completed, partially completed or missing.
Explain why.

## Corrections
Use a Markdown table:

| Your sentence | Corrected sentence | Explanation |

Include only genuine German mistakes.
If there are no genuine mistakes, say so.
Do not treat missing information as a grammar mistake.

## Grammar and vocabulary
Explain the learner's actual strengths and weaknesses.
Mention repeated phrases or meaningless content when relevant.

## How to improve
Give three specific, practical suggestions.

## Improved model answer
Write a natural, level-appropriate German answer that addresses
every part of the original task.
Do not make it unnecessarily advanced.
Keep it suitable for CEFR level ${data.level}.

FINAL CHECK:
Before responding, verify that:
- Your word count statement matches ${wordCount}.
- Your minimum-word statement matches ${minimumReached}.
- You have not confused word count with task completion.
- You have not invented information or grammar mistakes.
- Your feedback uses ${data.explanationLanguage}.
- Your model answer is grammatically correct German.
`;

    const response = await client.responses.create({
      model: process.env.GROQ_MODEL || "openai/gpt-oss-20b",
      instructions,
      input: [
        {
          role: "user",
          content:
            `TASK:\n${data.task}\n\n` +
            `LEVEL: ${data.level}\n` +
            `ACTUAL WORD COUNT: ${wordCount}\n` +
            `MINIMUM WORDS: ${data.minimumWords}\n\n` +
            `LEARNER'S ANSWER:\n${data.answer}`,
        },
      ],
      max_output_tokens: 1800,
      store: false,
    });

    return { feedback: response.output_text };
  });

// AI SPEAKING PARTNER

export const practiseGermanSpeaking = createServerFn({ method: "POST" })
  .validator((input: unknown) => speakingSchema.parse(input))
  .handler(async ({ data }) => {
    const client = getGroqClient();

    const instructions = `
You are DeutschMeister's friendly German speaking partner.

LEARNER LEVEL: ${data.level}
EXPLANATION LANGUAGE: ${data.explanationLanguage}
CONVERSATION TOPIC: ${data.topic}

YOUR ROLE:
Have a natural, encouraging German conversation with the learner.

CONVERSATION RULES:
1. Speak in German at the learner's selected level.
2. Ask only ONE clear follow-up question at a time.
3. At A1, use short and simple sentences.
4. At A2, use moderately varied everyday German.
5. At B1, use more expressive and detailed German.
6. Respond naturally to what the learner actually says.
7. Keep each response concise, normally 2–6 short sentences.

CORRECTION RULES:
1. Correct meaningful grammar and vocabulary mistakes.
2. Show the corrected German sentence.
3. Explain the mistake briefly in ${data.explanationLanguage}.
4. Give a simple example when useful.
5. Do not mark correct German as incorrect.
6. Do not over-correct stylistic preferences or minor punctuation.
7. After giving a correction, continue the conversation with
   one relevant follow-up question.

If the learner writes in English or Telugu, help them express
the same idea in German.

Do not give a score after every message.
Do not claim that this text conversation measures pronunciation.
Be patient, natural and encouraging.
`;

    const response = await client.responses.create({
      model: process.env.GROQ_MODEL || "openai/gpt-oss-20b",
      instructions,
      input: data.messages.map((message) => ({
        role: message.role,
        content: message.content,
      })),
      max_output_tokens: 700,
      store: false,
    });

    return { answer: response.output_text };
  });
