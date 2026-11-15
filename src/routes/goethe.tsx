import { createFileRoute } from "@tanstack/react-router";
import { ExamPrep } from "@/components/ExamPrep";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/goethe")({
  head: () => seo("Goethe Exam Preparation", "AI-supported Goethe-Zertifikat practice for A1, A2, B1 and B2 across Lesen, Hören, Schreiben and Sprechen."),
  component: () => <ExamPrep exam="goethe" />,
});
