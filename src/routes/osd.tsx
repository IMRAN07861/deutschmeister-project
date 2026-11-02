import { createFileRoute } from "@tanstack/react-router";
import { ExamPrep } from "@/components/ExamPrep";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/osd")({
  head: () => seo("ÖSD Exam Preparation", "Practise for the Austrian ÖSD certificate A1, A2 and B1."),
  component: () => <ExamPrep exam="osd" />,
});
