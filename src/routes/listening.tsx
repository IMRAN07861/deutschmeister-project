import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Card, PageHeader, QuizBlock, SpeakButton } from "@/components/learn";
import { LISTENING } from "@/lib/content";
import { useProgress } from "@/lib/store";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/listening")({
  head: () => seo("Listening Practice", "German listening exercises with comprehension questions."),
  component: Page,
});

function Page() {
  const { state } = useProgress();
  const [show, setShow] = useState<Record<string, boolean>>({});
  return (
    <>
      <PageHeader title="Listening Practice" de="Hören" desc="Play the audio (as often as you like), then answer." module="/listening" />
      <div className="space-y-4">
        {LISTENING[state.level].map((l, i) => (
          <Card key={l.id}>
            <div className="flex flex-wrap items-center gap-2">
              <p className="flex-1 font-semibold">Aufgabe {i + 1}</p>
              <SpeakButton text={l.text} label="Abspielen" />
              <button onClick={() => setShow((s) => ({ ...s, [l.id]: !s[l.id] }))} className="text-xs font-semibold text-primary-glow">{show[l.id] ? "Text ausblenden" : "Transkript"}</button>
            </div>
            {show[l.id] && <p className="mt-3 rounded-xl bg-muted p-3 text-sm italic">{l.text}</p>}
            <div className="mt-4"><QuizBlock quiz={[l.q]} module="listening" itemPrefix={l.id} xp={15} /></div>
          </Card>
        ))}
      </div>
    </>
  );
}
