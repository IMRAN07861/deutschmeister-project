import { createFileRoute } from "@tanstack/react-router";
import { ExamPrep } from "@/components/ExamPrep";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/osd")({
  head: () => seo("ÖSD Exam Preparation", "AI-supported ÖSD practice for A1, A2, B1 and B2 across Lesen, Hören, Schreiben and Sprechen."),
  component: () => <ExamPrep exam="osd" />,
});
