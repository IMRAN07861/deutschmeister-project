import { createFileRoute } from "@tanstack/react-router";
import { Card, PageHeader, ProgressBar } from "@/components/learn";
import { NAV } from "@/lib/nav";
import { LEVELS, useProgress } from "@/lib/store";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/progress")({
  head: () => seo("Progress Tracking", "See your XP, streak and completed exercises per level and module."),
  component: Page,
});

function Page() {
  const { state } = useProgress();
  const modules = NAV.filter((n) => n.group !== "account" && n.to !== "/" && n.to !== "/tutor");
  const count = (lvl: string, to: string) => (state.completed[`${lvl}:${to.slice(1)}`] || []).length;
  const total = (lvl: string) => modules.reduce((s, m) => s + count(lvl, m.to), 0);
  const days = Object.keys(state.challengesDone).length;
  return (
    <>
      <PageHeader title="Progress" de="Fortschritt" desc="Everything you've completed so far." />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[["XP", state.xp], ["Serie", `${state.streak} Tage`], ["Aktive Tage", days], ["Erledigt", LEVELS.reduce((s, l) => s + total(l), 0)]].map(([k, v]) => (
          <Card key={k}><p className="text-xs text-muted-foreground">{k}</p><p className="font-display text-2xl font-bold">{v}</p></Card>
        ))}
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        {LEVELS.map((l) => (
          <Card key={l}>
            <h2 className="text-xl font-bold">{l}</h2>
            <ul className="mt-3 space-y-2">
              {modules.map((m) => {
                const c = count(l, m.to);
                return <li key={m.to} className="text-sm"><div className="flex justify-between"><span>{m.label}</span><span className="text-muted-foreground">{c}</span></div><ProgressBar value={Math.min(100, c * 10)} className="mt-1 h-1.5" /></li>;
              })}
            </ul>
          </Card>
        ))}
      </div>
    </>
  );
}
