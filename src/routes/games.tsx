import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Btn, Card, PageHeader } from "@/components/learn";
import { VOCAB } from "@/lib/content";
import { useProgress } from "@/lib/store";
import { seo } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/games")({
  head: () => seo("Games & Puzzles", "Article challenge and word scramble games for German learners."),
  component: Page,
});

const shuffle = <T,>(a: T[]) => [...a].sort(() => Math.random() - 0.5);

function ArticleGame() {
  const { state, addXp } = useProgress();
  const nouns = VOCAB[state.level].filter((w) => w.article);
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [fb, setFb] = useState<string | null>(null);
  const w = nouns[i % nouns.length]!;
  const pick = (a: string) => {
    const ok = a === w.article;
    setFb(ok ? "Richtig!" : `Falsch – ${w.article} ${w.de}`);
    if (ok) { setScore((s) => s + 1); addXp(2); }
    setTimeout(() => { setFb(null); setI((v) => v + 1); }, 900);
  };
  return (
    <Card>
      <div className="flex justify-between"><h2 className="font-semibold">Der, die oder das?</h2><span className="text-sm font-bold text-primary-glow">Punkte: {score}</span></div>
      <p className="my-6 text-center font-display text-4xl font-bold">{w.de}</p>
      <div className="grid grid-cols-3 gap-2">{["der", "die", "das"].map((a) => <Btn key={a} variant="soft" disabled={!!fb} onClick={() => pick(a)} className="py-3 text-base">{a}</Btn>)}</div>
      <p className="mt-3 h-5 text-center text-sm font-semibold">{fb}</p>
    </Card>
  );
}

function Scramble() {
  const { state, addXp } = useProgress();
  const words = VOCAB[state.level];
  const [i, setI] = useState(0);
  const target = words[i % words.length]!.de;
  const [letters, setLetters] = useState<string[]>([]);
  const [picked, setPicked] = useState<number[]>([]);
  useEffect(() => { setLetters(shuffle(target.split(""))); setPicked([]); }, [target]);
  const guess = useMemo(() => picked.map((p) => letters[p]).join(""), [picked, letters]);
  const solved = guess.toLowerCase() === target.toLowerCase();
  useEffect(() => { if (solved && guess) addXp(5); }, [solved]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Card>
      <h2 className="font-semibold">Buchstabensalat</h2>
      <p className="text-sm text-muted-foreground">Hinweis: {words[i % words.length]!.en}</p>
      <p className={cn("my-5 min-h-10 text-center font-display text-3xl font-bold tracking-widest", solved && "text-success")}>{guess || "…"}</p>
      <div className="flex flex-wrap justify-center gap-2">
        {letters.map((l, idx) => (
          <button key={idx} disabled={picked.includes(idx) || solved} onClick={() => setPicked((p) => [...p, idx])} className="h-10 w-10 rounded-xl bg-secondary font-bold disabled:opacity-30">{l}</button>
        ))}
      </div>
      <div className="mt-4 flex justify-center gap-2">
        <Btn variant="ghost" onClick={() => setPicked([])}>Zurücksetzen</Btn>
        <Btn onClick={() => setI((v) => v + 1)}>{solved ? "Weiter (+5 XP)" : "Überspringen"}</Btn>
      </div>
    </Card>
  );
}

function Page() {
  return (
    <>
      <PageHeader title="Games & Puzzles" de="Spiele" desc="Quick games that earn XP." module="/games" />
      <div className="grid gap-6 lg:grid-cols-2"><ArticleGame /><Scramble /></div>
    </>
  );
}
