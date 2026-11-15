import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Check, BookOpen, Lightbulb, AlertCircle } from "lucide-react";
import { Card, PageHeader, QuizBlock } from "@/components/learn";
import { GRAMMAR } from "@/lib/content";
import { useProgress } from "@/lib/store";
import { seo } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/grammar")({
  head: () => seo("Grammar Academy", "Detailed German grammar lessons with examples, rules and practice quizzes."),
  component: Page,
});

function Page() {
  const { state, isDone } = useProgress();
  const lessons = GRAMMAR[state.level];
  const [id, setId] = useState<string | null>(null);
  const g = lessons.find((l) => l.id === id) ?? lessons[0]!;
  const completed = lessons.filter((l) => l.quiz.every((q) => isDone("grammar", l.id + q.id))).length;
  return (
    <>
      <PageHeader title="Grammar Academy" de="Grammatik" desc="Learn the rule step by step, study real examples, then test what you remember." module="/grammar" />
      <div className="mb-5 card p-4">
        <div className="flex items-center justify-between gap-3 text-sm"><span className="font-semibold">Your {state.level} lessons</span><span className="text-muted-foreground">{completed} of {lessons.length} completed</span></div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-hero transition-all" style={{ width: `${(completed / lessons.length) * 100}%` }} /></div>
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-2">
          {lessons.map((l, index) => {
            const done = l.quiz.every((q) => isDone("grammar", l.id + q.id));
            return (
              <button key={l.id} onClick={() => setId(l.id)} className={cn("card flex w-full items-center gap-3 p-4 text-left transition hover:-translate-y-0.5", g.id === l.id && "ring-2 ring-primary-glow")}>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-xs font-bold">{index + 1}</span>
                <div className="min-w-0 flex-1"><p className="font-semibold">{l.title}</p><p className="mt-0.5 text-xs text-muted-foreground">{l.summary}</p></div>
                {done && <Check className="h-4 w-4 shrink-0 text-success" />}
              </button>
            );
          })}
        </div>
        <Card className="lg:col-span-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary-glow"><BookOpen className="h-4 w-4" /> Lesson</div>
          <h2 className="mt-2 text-2xl font-bold">{g.title}</h2>
          <p className="mt-1 text-muted-foreground">{g.summary}</p>
          <p className="mt-4 leading-7">{g.explanation}</p>
          <section className="mt-6">
            <h3 className="mb-3 font-semibold">The rules</h3>
            <ul className="space-y-2">{g.rules.map((rule, i) => <li key={i} className="flex gap-2 rounded-xl bg-muted/70 px-3 py-2.5 text-sm"><span className="font-bold text-primary-glow">{i + 1}.</span><span>{rule}</span></li>)}</ul>
          </section>
          {g.table && <div className="mt-5 overflow-hidden rounded-xl border"><table className="w-full text-sm"><tbody>{g.table.map((r, i) => <tr key={i} className="border-b last:border-0 even:bg-muted/60">{r.map((c, j) => <td key={j} className={cn("px-3 py-2.5", j === 1 && "font-semibold text-primary-glow")}>{c}</td>)}</tr>)}</tbody></table></div>}
          <section className="mt-6">
            <h3 className="mb-3 font-semibold">Examples with meaning</h3>
            <div className="space-y-2">{g.examples.map((ex, i) => <div key={i} className="rounded-xl border p-3"><p className="font-semibold">{ex.de}</p><p className="mt-1 text-sm text-muted-foreground">{ex.en}</p></div>)}</div>
          </section>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-3"><div className="mb-1 flex items-center gap-2 text-sm font-semibold"><AlertCircle className="h-4 w-4" /> Common mistake</div><p className="text-sm leading-6">{g.mistake}</p></div>
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-3"><div className="mb-1 flex items-center gap-2 text-sm font-semibold"><Lightbulb className="h-4 w-4" /> Learning tip</div><p className="text-sm leading-6">{g.tip}</p></div>
          </div>
          <h3 className="mb-3 mt-7 font-semibold">Practice – check your understanding</h3>
          <QuizBlock key={g.id} quiz={g.quiz} module="grammar" itemPrefix={g.id} />
        </Card>
      </div>
    </>
  );
}
