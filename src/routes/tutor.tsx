import { createFileRoute } from "@tanstack/react-router";
import { Bot, MessageSquare, Mic, PenLine } from "lucide-react";
import { Card, PageHeader } from "@/components/learn";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/tutor")({
  head: () => seo("AI German Tutor", "Conversation practice and feedback with an AI German tutor."),
  component: Page,
});

const FEATURES = [
  { icon: MessageSquare, t: "Conversation practice", d: "Chat in German at your level with corrections." },
  { icon: PenLine, t: "Writing feedback", d: "Corrections and explanations for your Writing submissions." },
  { icon: Mic, t: "Pronunciation feedback", d: "Analysis of your Speaking recordings." },
];

function Page() {
  return (
    <>
      <PageHeader title="AI German Tutor" de="Tutor" desc="Your personal tutor — ready to be connected." module="/tutor" />
      <Card className="text-center">
        <Bot className="mx-auto h-12 w-12 text-primary-glow" />
        <h2 className="mt-3 text-xl font-bold">Not connected yet</h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">The tutor needs an AI service. Once it's enabled, these features will work here:</p>
      </Card>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        {FEATURES.map((f) => <Card key={f.t}><f.icon className="h-5 w-5 text-primary-glow" /><p className="mt-2 font-semibold">{f.t}</p><p className="text-sm text-muted-foreground">{f.d}</p></Card>)}
      </div>
    </>
  );
}
