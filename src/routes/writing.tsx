import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Btn, Card, PageHeader, ProgressBar } from "@/components/learn";
import { WRITING } from "@/lib/content";
import { useProgress } from "@/lib/store";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/writing")({
  head: () => seo("Writing Practice", "Exam-style German writing tasks with word targets and drafts."),
  component: Page,
});

function Page() {
  const { state, complete } = useProgress();
  const task = WRITING[state.level][0]!;
  const key = `dm:draft:${state.level}`;
  const [text, setText] = useState("");
  useEffect(() => { setText(localStorage.getItem(key) || ""); }, [key]);
  useEffect(() => { localStorage.setItem(key, text); }, [key, text]);
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;

  return (
    <>
      <PageHeader title="Writing Practice" de="Schreiben" desc="Your draft saves automatically. Reach the word target to submit." module="/writing" />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <p className="font-semibold">{task.task}</p>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={12} placeholder="Schreiben Sie hier…" className="mt-4 w-full rounded-xl border bg-background p-3 leading-relaxed" />
          <div className="mt-3 flex items-center gap-4">
            <div className="flex-1"><ProgressBar value={(words / task.minWords) * 100} /><p className="mt-1 text-xs text-muted-foreground">{words}/{task.minWords} Wörter</p></div>
            <Btn disabled={words < task.minWords} onClick={() => { complete("writing", `${task.id}-${Date.now()}`, 25); toast.success("Text gespeichert! +25 XP"); }}>Abgeben</Btn>
          </div>
          <p className="mt-4 rounded-xl bg-muted p-3 text-xs text-muted-foreground">Automatic AI correction is not connected yet. This is where tutor feedback will appear once an AI service is enabled.</p>
        </Card>
        <Card>
          <h3 className="font-semibold">Redemittel</h3>
          <ul className="mt-3 space-y-2">{task.hints.map((h) => <li key={h}><button onClick={() => setText((t) => (t ? t + " " : "") + h)} className="w-full rounded-xl bg-secondary px-3 py-2 text-left text-sm hover:bg-accent">{h}</button></li>)}</ul>
        </Card>
      </div>
    </>
  );
}
