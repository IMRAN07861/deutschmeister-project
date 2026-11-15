import { createFileRoute } from "@tanstack/react-router";
import { Card, PageHeader, SpeakButton } from "@/components/learn";
import { ALPHABET, SOUNDS } from "@/lib/content";
import { speak } from "@/lib/speech";
import { useProgress } from "@/lib/store";
import { seo } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/alphabet")({
  head: () => seo("Alphabet & Pronunciation", "Hear every letter of the German alphabet including umlauts and ß."),
  component: Page,
});

function Page() {
  const { complete, isDone, state } = useProgress();
  return (
    <>
      <PageHeader title="Alphabet & Pronunciation" de="Alphabet" desc="Tap a letter to hear it and an example word." module="/alphabet" />
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-6">
        {ALPHABET.map((a) => (
          <button key={a.l} onClick={() => { speak(`${a.l}. ${a.ex}`, state.speechRate); complete("alphabet", a.l, 2); }}
            className={cn("card p-4 text-left transition hover:-translate-y-0.5", isDone("alphabet", a.l) && "ring-2 ring-primary-glow")}>
            <p className="font-display text-3xl font-bold">{a.l}<span className="text-lg text-muted-foreground">{a.l.toLowerCase()}</span></p>
            <p className="text-xs text-muted-foreground">„{a.say}“ · {a.ex}</p>
          </button>
        ))}
      </div>
      <h2 className="mb-3 mt-8 text-xl font-bold">Besondere Laute</h2>
      <div className="grid gap-3 md:grid-cols-2">
        {SOUNDS.map((s) => (
          <Card key={s.s} className="flex items-center gap-4">
            <p className="w-20 font-display text-2xl font-bold text-primary-glow">{s.s}</p>
            <div className="flex-1"><p className="font-medium">{s.ex}</p><p className="text-xs text-muted-foreground">{s.tip}</p></div>
            <SpeakButton text={s.ex} />
          </Card>
        ))}
      </div>
    </>
  );
}
