import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import { Btn, Card, PageHeader, QuizBlock } from "@/components/learn";
import { EXAMS, EXAM_QUIZ } from "@/lib/content";
import { useProgress } from "@/lib/store";

const PART_LINK = { Lesen: "/reading", Hören: "/listening", Schreiben: "/writing", Sprechen: "/speaking" } as const;

export function ExamPrep({ exam }: { exam: keyof typeof EXAMS }) {
  const { state } = useProgress();
  const e = EXAMS[exam];
  const [running, setRunning] = useState(false);
  const [secs, setSecs] = useState(300);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setSecs((s) => (s <= 1 ? (setRunning(false), 0) : s - 1)), 1000);
    return () => clearInterval(t);
  }, [running]);

  return (
    <>
      <PageHeader title={`${e.name} ${state.level}`} de="Prüfungsvorbereitung" desc={e.note} module={`/${exam}`} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {e.parts.map((p) => (
          <Link key={p} to={PART_LINK[p as keyof typeof PART_LINK]} className="card p-4 hover:-translate-y-0.5 transition">
            <p className="font-semibold">{p}</p><p className="text-xs text-muted-foreground">Üben →</p>
          </Link>
        ))}
      </div>
      <Card className="mt-6">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="flex-1 text-xl font-bold">Modelltest: Sprachbausteine</h2>
          <span className="flex items-center gap-1 font-mono text-lg font-bold"><Clock className="h-4 w-4" />{Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")}</span>
          <Btn onClick={() => { setSecs(300); setRunning(true); }}>{running ? "Neu starten" : "Test starten"}</Btn>
        </div>
        <div className="mt-5"><QuizBlock key={`${state.level}-${running}`} quiz={EXAM_QUIZ[state.level]} module={exam} itemPrefix={state.level} xp={20} /></div>
      </Card>
    </>
  );
}
