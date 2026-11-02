import { createFileRoute } from "@tanstack/react-router";
import { ExamPrep } from "@/components/ExamPrep";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/goethe")({
  head: () => seo("Goethe Exam Preparation", "Practise for the Goethe-Zertifikat A1, A2 and B1 with timed model tests."),
  component: () => <ExamPrep exam="goethe" />,
});
