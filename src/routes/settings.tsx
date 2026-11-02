import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Btn, Card, PageHeader, SpeakButton } from "@/components/learn";
import { LEVELS, useProgress, type Level } from "@/lib/store";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/settings")({
  head: () => seo("Settings", "Set your name, level, daily goal and speech speed."),
  component: Page,
});

function Page() {
  const { state, update, reset } = useProgress();
  const field = "mt-1 w-full rounded-xl border bg-background px-3 py-2";
  return (
    <>
      <PageHeader title="Settings" de="Einstellungen" desc="Saved on this device. Accounts and cloud sync can be added later." />
      <Card className="max-w-xl space-y-5">
        <label className="block text-sm font-medium">Name<input className={field} value={state.name} onChange={(e) => update({ name: e.target.value })} /></label>
        <label className="block text-sm font-medium">Niveau
          <select className={field} value={state.level} onChange={(e) => update({ level: e.target.value as Level })}>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select>
        </label>
        <label className="block text-sm font-medium">Tagesziel (XP)
          <select className={field} value={state.dailyGoal} onChange={(e) => update({ dailyGoal: +e.target.value })}>{[20, 50, 100, 200].map((g) => <option key={g} value={g}>{g}</option>)}</select>
        </label>
        <label className="block text-sm font-medium">Sprechtempo: {state.speechRate.toFixed(1)}×
          <input type="range" min={0.5} max={1.3} step={0.1} value={state.speechRate} onChange={(e) => update({ speechRate: +e.target.value })} className="mt-2 w-full" />
        </label>
        <SpeakButton text="Guten Tag! So klingt die Stimme." label="Stimme testen" />
        <div className="border-t pt-5">
          <Btn variant="ghost" className="text-destructive" onClick={() => { if (confirm("Reset all progress?")) { reset(); toast("Fortschritt zurückgesetzt"); } }}>Fortschritt zurücksetzen</Btn>
        </div>
      </Card>
    </>
  );
}
