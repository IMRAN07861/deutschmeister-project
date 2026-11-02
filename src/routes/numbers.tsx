import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Btn, Card, PageHeader, SpeakButton } from "@/components/learn";
import { numberToGerman } from "@/lib/german-time";
import { useProgress } from "@/lib/store";
import { seo } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/numbers")({
  head: () => seo("Numbers & Counting", "Learn German numbers 0–100 and practise with a listening quiz."),
  component: Page,
});

const rand = () => Math.floor(Math.random() * 100);

function Page() {
  const { addXp } = useProgress();
  const [n, setN] = useState(21);
  const [target, setTarget] = useState(37);
  const [guess, setGuess] = useState("");
  const [result, setResult] = useState<null | boolean>(null);
  return (
    <>
      <PageHeader title="Numbers & Counting" de="Zahlen" desc="German says the ones before the tens: 21 = einundzwanzig." module="/numbers" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="font-semibold">Zahlen-Explorer</h2>
          <input type="range" min={0} max={100} value={n} onChange={(e) => setN(+e.target.value)} className="mt-6 w-full accent-[var(--primary-glow)]" />
          <p className="mt-4 font-display text-6xl font-bold">{n}</p>
          <p className="mt-1 text-xl text-primary-glow">{numberToGerman(n)}</p>
          <SpeakButton text={String(n)} label="Anhören" className="mt-4" />
        </Card>
        <Card>
          <h2 className="font-semibold">Hörquiz</h2>
          <p className="text-sm text-muted-foreground">Listen and type the number you hear.</p>
          <div className="mt-4 flex gap-2">
            <SpeakButton text={String(target)} label="Zahl abspielen" />
            <Btn variant="ghost" onClick={() => { setTarget(rand()); setResult(null); setGuess(""); }}>Neue Zahl</Btn>
          </div>
          <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); const ok = +guess === target; setResult(ok); if (ok) addXp(5); }}>
            <input value={guess} onChange={(e) => setGuess(e.target.value)} inputMode="numeric" placeholder="z. B. 42" className="flex-1 rounded-xl border bg-background px-3 py-2" />
            <Btn type="submit">Prüfen</Btn>
          </form>
          {result !== null && <p className={cn("mt-3 text-sm font-semibold", result ? "text-success" : "text-destructive")}>{result ? "Richtig! +5 XP" : `Leider falsch – es war ${target} (${numberToGerman(target)}).`}</p>}
        </Card>
      </div>
      <div className="mt-6 grid grid-cols-4 gap-2 sm:grid-cols-7 lg:grid-cols-10">
        {Array.from({ length: 21 }, (_, i) => i).concat([30, 40, 50, 60, 70, 80, 90, 100]).map((i) => (
          <button key={i} onClick={() => setN(i)} className="card p-2 text-center"><p className="font-bold">{i}</p><p className="truncate text-[10px] text-muted-foreground">{numberToGerman(i)}</p></button>
        ))}
      </div>
    </>
  );
}
