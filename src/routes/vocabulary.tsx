import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Check, RotateCw } from "lucide-react";
import { Btn, Card, PageHeader, ProgressBar, SpeakButton } from "@/components/learn";
import { VOCAB } from "@/lib/content";
import { useProgress } from "@/lib/store";
import { seo } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/vocabulary")({
  head: () => seo("Vocabulary Academy", "Flashcards with articles, examples and pronunciation for A1, A2 and B1."),
  component: Page,
});

function Page() {
  const { state, complete, isDone } = useProgress();
  const words = VOCAB[state.level];
  const [i, setI] = useState(0);
  const [flip, setFlip] = useState(false);
  const [topic, setTopic] = useState("Alle");
  const w = words[i % words.length]!;
  const learned = words.filter((x) => isDone("vocabulary", x.de)).length;
  const topics = ["Alle", ...new Set(words.map((x) => x.topic))];
  const next = () => { setFlip(false); setI((v) => (v + 1) % words.length); };

  return (
    <>
      <PageHeader title="Vocabulary Academy" de="Wortschatz" desc="Flip the card, listen, then mark the word as learned." module="/vocabulary" />
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <button onClick={() => setFlip(!flip)} className="bg-hero grid h-64 w-full place-items-center rounded-3xl p-6 text-center text-primary-foreground shadow-card">
            {!flip ? (
              <div><p className="text-sm opacity-70">{w.topic}</p><p className="font-display text-4xl font-bold">{w.article && <span className="opacity-60">{w.article} </span>}{w.de}</p><p className="mt-3 text-xs opacity-60">Tippen zum Umdrehen</p></div>
            ) : (
              <div><p className="font-display text-3xl font-bold">{w.en}</p><p className="mt-3 italic opacity-80">„{w.example}“</p></div>
            )}
          </button>
          <div className="mt-4 flex flex-wrap gap-2">
            <SpeakButton text={`${w.article ?? ""} ${w.de}. ${w.example}`} label="Anhören" />
            <Btn variant="soft" onClick={next}><RotateCw className="h-4 w-4" />Nochmal später</Btn>
            <Btn onClick={() => { complete("vocabulary", w.de, 5); next(); }}><Check className="h-4 w-4" />Gelernt</Btn>
          </div>
        </div>
        <Card className="lg:col-span-2">
          <p className="text-sm font-semibold">{learned}/{words.length} gelernt</p>
          <ProgressBar value={(learned / words.length) * 100} className="mt-2" />
          <div className="mt-4 flex flex-wrap gap-1.5">
            {topics.map((t) => <button key={t} onClick={() => setTopic(t)} className={cn("rounded-full px-3 py-1 text-xs", topic === t ? "bg-primary text-primary-foreground" : "bg-muted")}>{t}</button>)}
          </div>
          <ul className="mt-4 divide-y">
            {words.filter((x) => topic === "Alle" || x.topic === topic).map((x) => (
              <li key={x.de} className="flex items-center gap-2 py-2 text-sm">
                <button className="flex-1 text-left" onClick={() => { setI(words.indexOf(x)); setFlip(false); }}>
                  <span className="text-muted-foreground">{x.article} </span><strong>{x.de}</strong> <span className="text-muted-foreground">– {x.en}</span>
                </button>
                {isDone("vocabulary", x.de) && <Check className="h-4 w-4 text-success" />}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
