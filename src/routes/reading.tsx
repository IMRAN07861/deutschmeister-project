import { createFileRoute } from "@tanstack/react-router";
import { Card, PageHeader, QuizBlock, SpeakButton } from "@/components/learn";
import { READING } from "@/lib/content";
import { useProgress } from "@/lib/store";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/reading")({
  head: () => seo("Reading Practice", "Level-appropriate German texts with comprehension quizzes."),
  component: Page,
});

function Page() {
  const { state } = useProgress();
  return (
    <>
      <PageHeader title="Reading Practice" de="Lesen" desc="Read the text, then answer the questions." module="/reading" />
      {READING[state.level].map((r) => (
        <div key={r.id} className="grid gap-6 lg:grid-cols-2">
          <Card>
            <div className="flex items-center justify-between"><h2 className="text-xl font-bold">{r.title}</h2><SpeakButton text={r.text} label="Vorlesen" /></div>
            <p className="mt-4 leading-relaxed">{r.text}</p>
          </Card>
          <Card><h3 className="mb-4 font-semibold">Fragen</h3><QuizBlock quiz={r.quiz} module="reading" itemPrefix={r.id} xp={15} /></Card>
        </div>
      ))}
    </>
  );
}
