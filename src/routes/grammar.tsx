import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Check } from "lucide-react";
import { Card, PageHeader, QuizBlock } from "@/components/learn";
import { GRAMMAR } from "@/lib/content";
import { useProgress } from "@/lib/store";
import { seo } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/grammar")({
  head: () => seo("Grammar Academy", "Clear German grammar lessons with tables and quizzes per level."),
  component: Page,
});

function Page() {
  const { state, isDone } = useProgress();
  const lessons = GRAMMAR[state.level];
  const [id, setId] = useState<string | null>(null);
  const g = lessons.find((l) => l.id === id) ?? lessons[0]!;
  return (
    <>
      <PageHeader title="Grammar Academy" de="Grammatik" desc="Pick a topic, study the rule, then test yourself." module="/grammar" />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-2">
          {lessons.map((l) => {
            const done = l.quiz.every((q) => isDone("grammar", l.id + q.id));
            return (
              <button key={l.id} onClick={() => setId(l.id)} className={cn("card flex w-full items-center gap-3 p-4 text-left", g.id === l.id && "ring-2 ring-primary-glow")}>
                <div className="flex-1"><p className="font-semibold">{l.title}</p><p className="text-xs text-muted-foreground">{l.summary}</p></div>
                {done && <Check className="h-4 w-4 text-success" />}
              </button>
            );
          })}
        </div>
        <Card className="lg:col-span-2">
          <h2 className="text-2xl font-bold">{g.title}</h2>
          <p className="mt-1 text-muted-foreground">{g.summary}</p>
          {g.table && (
            <table className="mt-4 w-full overflow-hidden rounded-xl text-sm">
              <tbody>{g.table.map((r, i) => <tr key={i} className="even:bg-muted">{r.map((c, j) => <td key={j} className={cn("px-3 py-2", j === 1 && "font-semibold text-primary-glow")}>{c}</td>)}</tr>)}</tbody>
            </table>
          )}
          <h3 className="mb-3 mt-6 font-semibold">Übung</h3>
          <QuizBlock key={g.id} quiz={g.quiz} module="grammar" itemPrefix={g.id} />
        </Card>
      </div>
    </>
  );
}
