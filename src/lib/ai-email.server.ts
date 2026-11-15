import OpenAI from "openai";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const emailTaskSchema = z.object({
  exam: z.enum(["goethe", "osd"]),
  level: z.enum(["A1", "A2", "B1", "B2"]),
  writingType: z.enum(["formal", "informal"]),
  explanationLanguage: z.enum(["English", "German", "Telugu"]),
  variation: z.string().min(1).max(80),
});

function getGroqClient() {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error("AI writing is not configured. Check GROQ_API_KEY in your local .env file.");
  }
  return new OpenAI({ apiKey, baseURL: "https://api.groq.com/openai/v1" });
}

const WORD_TARGET: Record<"A1" | "A2" | "B1" | "B2", number> = {
  A1: 30,
  A2: 50,
  B1: 80,
  B2: 120,
};

export const generateGermanEmailTask = createServerFn({ method: "POST" })
  .validator((input: unknown) => emailTaskSchema.parse(input))
  .handler(async ({ data }) => {
    const client = getGroqClient();
    const register = data.writingType === "formal"
      ? `FORMAL email. The learner writes to an unknown person, company, school, hotel, office, or service provider. The task must require formal Sie/Ihnen/Ihr forms, an appropriate formal greeting (for example, Sehr geehrte Damen und Herren / Sehr geehrte Frau ...), and a formal closing (Mit freundlichen Grüßen).`
      : `INFORMAL email. The learner writes to a friend, family member, or familiar person. The task must require informal du/dir/dein forms, a natural greeting (for example, Liebe/Lieber ... / Hallo ...), and an informal closing (Viele Grüße / Liebe Grüße).`;

    const instructions = `
You create original German email-writing practice tasks for DeutschMeister.
Create ONE realistic ${data.exam === "goethe" ? "Goethe-Zertifikat" : "ÖSD"} ${data.level} writing task.
Generation variation key: ${data.variation}. Use this key to choose a fresh scenario and do not reuse the standard picnic invitation scenario.
${register}

The learner must write a complete email, not choose multiple-choice answers. Never add quiz questions, answer options, or reading-comprehension questions to a writing task.
Vary the task type across generations: reply to an incoming email, invitation,
request for information, apology, cancellation, complaint, thank-you message,
or arranging an appointment. If you choose a reply task, include a short,
realistic incoming email that the learner must answer. The incoming email must
fit the selected register and level.

Level requirements:
- A1: 30–40 words; 3–5 short main-clause sentences; familiar concrete situation; simple present tense and basic time/place details.
- A2: 50–70 words; connected sentences using und, aber, denn, weil; routine situation with a reason or explanation.
- B1: 80–100 words; coherent paragraphs, explain a problem or situation, give reasons and make a suggestion or opinion; use subordinate clauses and connectors.
- B2: 120–160 words; well-structured, nuanced communication, justify a position, weigh options or propose a solution; varied sentence structures and precise vocabulary.

Return ONLY the task in clear Markdown using this exact structure:
## Situation
Explain who the learner is writing to and why.

## Your task
Give the learner direct instructions in simple English. State whether this is a
reply to an incoming email or a new email.

## Email to reply to
Include this section ONLY if the task is a reply. Write the incoming email in
German. Otherwise omit this section.

## Include these points
Give 3-5 concrete points the learner must cover. Do not provide the answer.

## Word target
State that the recommended practice minimum is ${WORD_TARGET[data.level]} words.
Do not call this an official minimum or official exam requirement.

Do not provide a sample answer or model email. The learner must write it.
Do not use multiple-choice questions. Do not include the learner's completed email.
Keep the scenario age-appropriate, practical and varied. Avoid repeating the same topic every time. Make the selected level clearly visible in the complexity and expected response. For ÖSD, use Austrian context or vocabulary naturally when appropriate; for Goethe, use broadly standard German contexts. Do not make the two providers identical by default.
`;

    const response = await client.responses.create({
      model: process.env.GROQ_MODEL || "openai/gpt-oss-20b",
      instructions,
      input: `Exam: ${data.exam}. Level: ${data.level}. Email type: ${data.writingType}. Variation key: ${data.variation}.`,
      max_output_tokens: 1200,
      store: false,
    });

    const task = response.output_text?.trim();
    if (!task) {
      throw new Error("The AI returned an empty email task. Please try generating it again.");
    }

    return { task, minimumWords: WORD_TARGET[data.level] };
  });
