export type ExamProvider = "goethe" | "osd";
export type ExamLevel = "A1" | "A2" | "B1" | "B2";
export type ExamSkill = "Lesen" | "Hören" | "Schreiben" | "Sprechen";

export type SkillBlueprint = {
  minutes: number;
  format: string;
  tasks: string;
  notes?: string;
};

export type ExamBlueprint = {
  title: string;
  adultAge: string;
  skills: Record<ExamSkill, SkillBlueprint>;
  structureNote: string;
};

const blueprint = (
  title: string,
  adultAge: string,
  minutes: [number, number, number, number],
  formats: [string, string, string, string],
  tasks: [string, string, string, string],
  structureNote: string,
): ExamBlueprint => ({
  title,
  adultAge,
  skills: {
    Lesen: { minutes: minutes[0], format: formats[0], tasks: tasks[0] },
    Hören: { minutes: minutes[1], format: formats[1], tasks: tasks[1] },
    Schreiben: { minutes: minutes[2], format: formats[2], tasks: tasks[2] },
    Sprechen: { minutes: minutes[3], format: formats[3], tasks: tasks[3] },
  },
  structureNote,
});

// Times and task descriptions are based on official adult exam information.
// AI-generated items are original practice material, not official exam papers.
export const EXAM_BLUEPRINTS: Record<ExamProvider, Record<ExamLevel, ExamBlueprint>> = {
  goethe: {
    A1: blueprint("Goethe-Zertifikat A1: Start Deutsch 1", "Adults (recommended 16+)", [25, 20, 20, 15],
      ["Short notes, classified ads, signs and notices", "Short everyday conversations, telephone messages and public announcements", "Complete simple forms and write a short personal text", "Introduce yourself, ask and answer everyday questions, make a simple request"],
      ["Short texts with matching and true/false comprehension", "Short audio situations with detail questions", "Form fields plus a short everyday message", "Group-style introduction, question-and-answer and request"],
      "Four skills are examined. Speaking is normally a group examination."),
    A2: blueprint("Goethe-Zertifikat A2", "Adults", [30, 30, 30, 15],
      ["Short newspaper-style texts, emails, advertisements and public notices", "Everyday conversations, radio announcements, telephone messages and interviews", "Messages related to everyday life", "Ask and answer personal questions, talk about life and plan something together"],
      ["Several short texts and comprehension tasks", "Several everyday audio situations and comprehension tasks", "One or more short practical messages", "Personal conversation and joint planning"],
      "Four skills are examined; speaking is an oral pair examination."),
    B1: blueprint("Goethe-Zertifikat B1", "Adults", [65, 40, 60, 15],
      ["Blogs, newspaper articles, advertisements, opinions and written instructions", "Announcements, short talks, informal conversations and radio discussions", "Informal email, personal opinion text and short formal apology", "Plan together, present a familiar topic and respond to questions"],
      ["Five reading tasks", "Four listening tasks", "Three writing tasks", "Pair discussion, presentation and follow-up questions"],
      "Four independent modules. The B1 exam is jointly developed with ÖSD and the University of Fribourg."),
    B2: blueprint("Goethe-Zertifikat B2", "Adults", [65, 40, 75, 15],
      ["Forum posts, newspaper and magazine articles, commentaries and regulations", "Interviews, lectures, conversations and radio statements", "Forum-style opinion text and a formal professional message", "Give a presentation and discuss/exchange arguments"],
      ["Multiple reading texts and task types", "Multiple audio texts and task types", "Two substantial writing tasks", "Presentation followed by discussion"],
      "Four independent modules. Speaking is an oral pair examination."),
  },
  osd: {
    A1: blueprint("ÖSD Zertifikat A1", "Adults (14+)", [25, 10, 20, 10],
      ["Three tasks using authentic simple texts from Austria, Germany and Switzerland", "Three tasks using simple authentic everyday audio", "Complete a form and write a simple text", "Short self-introduction, simple picture description and role-play"],
      ["Three reading tasks", "Three listening tasks", "Form plus short written text", "Three speaking tasks"],
      "Two modules: written (Lesen, Hören, Schreiben) and oral (Sprechen). Oral preparation time is about 10 minutes."),
    A2: blueprint("ÖSD Zertifikat A2", "Adults (14+)", [30, 15, 30, 10],
      ["Everyday texts and practical information", "Routine conversations and everyday audio", "Short practical written communication", "Everyday oral communication and interaction"],
      ["Reading module tasks", "Listening module tasks", "Writing module tasks", "Individual or pair oral examination"],
      "Two modules: written (about 75 minutes total) and oral. Speaking preparation is about 10 minutes; oral exam about 10 minutes."),
    B1: blueprint("ÖSD Zertifikat B1", "Adults (16+)", [65, 40, 60, 15],
      ["Five tasks: blogs, newspaper articles, advertisements, opinions and instructions", "Four tasks: announcements, short talks, informal conversations and radio discussions", "Informal email, personal opinion and short formal apology", "Planning conversation, short presentation and feedback/questions"],
      ["Five reading tasks", "Four listening tasks", "Three writing tasks", "Pair examination (normally)"],
      "Four independent modules. This B1 exam is jointly developed with Goethe and the University of Fribourg. Speaking preparation is about 15 minutes."),
    B2: blueprint("ÖSD Zertifikat B2", "Adults (16+)", [90, 30, 90, 20],
      ["Four tasks using authentic texts from Austria, Germany and Switzerland", "Two tasks with authentic general and social-topic audio", "Formal email and argumentation/opinion text", "Information conversation, picture discussion and discussion"],
      ["Four reading tasks", "Two listening tasks", "Two writing texts", "Individual or pair examination; pair exam about 20–25 minutes"],
      "Two modules: written (about 210 minutes) and oral. Oral preparation is about 15 minutes; individual oral exam about 15–20 minutes."),
  },
};

export function getExamBlueprint(exam: ExamProvider, level: ExamLevel) {
  return EXAM_BLUEPRINTS[exam][level];
}
