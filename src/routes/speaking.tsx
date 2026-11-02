import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Mic, Square } from "lucide-react";
import { Btn, Card, PageHeader, SpeakButton } from "@/components/learn";
import { SPEAKING } from "@/lib/content";
import { getRecognizer } from "@/lib/speech";
import { useProgress } from "@/lib/store";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/speaking")({
  head: () => seo("Speaking Practice", "Listen, repeat and check your German pronunciation."),
  component: Page,
});

const norm = (s: string) => s.toLowerCase().replace(/[^a-zäöüß ]/g, "").trim();

function Page() {
  const { state, complete } = useProgress();
  const phrases = SPEAKING[state.level];
  const [active, setActive] = useState<string | null>(null);
  const [heard, setHeard] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");

  const record = (p: string) => {
    const r = getRecognizer();
    if (!r) { setMsg("Speech recognition isn't supported in this browser yet. Try Chrome or Edge — a server-side recognizer can be plugged in later."); return; }
    setActive(p);
    r.onresult = (e: any) => {
      const t = e.results[0][0].transcript as string;
      setHeard((h) => ({ ...h, [p]: t }));
      if (norm(t) === norm(p)) complete("speaking", p, 10);
    };
    r.onerror = (e: any) => setMsg(`Mikrofon-Fehler: ${e.error}`);
    r.onend = () => setActive(null);
    r.start();
  };

  return (
    <>
      <PageHeader title="Speaking Practice" de="Sprechen" desc="Listen to the model, then record yourself. Your browser transcribes what it heard." module="/speaking" />
      {msg && <p className="mb-4 rounded-xl bg-accent p-3 text-sm text-accent-foreground">{msg}</p>}
      <div className="space-y-3">
        {phrases.map((p) => {
          const h = heard[p];
          const ok = h && norm(h) === norm(p);
          return (
            <Card key={p}>
              <div className="flex flex-wrap items-center gap-3">
                <p className="flex-1 font-display text-lg font-semibold">{p}</p>
                <SpeakButton text={p} label="Vorsprechen" />
                <Btn variant={active === p ? "soft" : "primary"} onClick={() => record(p)} disabled={!!active}>
                  {active === p ? <><Square className="h-4 w-4" />Hört zu…</> : <><Mic className="h-4 w-4" />Aufnehmen</>}
                </Btn>
              </div>
              {h && <p className={`mt-3 text-sm ${ok ? "text-success" : "text-warning"}`}>Gehört: „{h}“ {ok ? "– perfekt! +10 XP" : "– fast, versuch es nochmal."}</p>}
            </Card>
          );
        })}
      </div>
    </>
  );
}
