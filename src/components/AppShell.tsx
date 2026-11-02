import { Link, useRouterState } from "@tanstack/react-router";
import { Flame, Menu, Sparkles, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { NAV, MOBILE_NAV } from "@/lib/nav";
import { LEVELS, useProgress } from "@/lib/store";
import { cn } from "@/lib/utils";

const GROUPS = { main: "Lernen", skills: "Fertigkeiten", exams: "Prüfung & Tutor", account: "Konto" } as const;

function LevelSwitch() {
  const { state, update } = useProgress();
  return (
    <div className="flex rounded-full bg-muted p-1" role="radiogroup" aria-label="Level">
      {LEVELS.map((l) => (
        <button key={l} role="radio" aria-checked={state.level === l} onClick={() => update({ level: l })}
          className={cn("rounded-full px-3 py-1 text-xs font-bold transition-all", state.level === l ? "bg-primary text-primary-foreground shadow" : "text-muted-foreground hover:text-foreground")}>
          {l}
        </button>
      ))}
    </div>
  );
}

function SideNav({ onNavigate }: { onNavigate?: () => void }) {
  const path = useRouterState({ select: (r) => r.location.pathname });
  return (
    <nav className="flex-1 space-y-6 overflow-y-auto px-3 pb-6">
      {(Object.keys(GROUPS) as (keyof typeof GROUPS)[]).map((g) => (
        <div key={g}>
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/50">{GROUPS[g]}</p>
          {NAV.filter((n) => n.group === g).map((n) => {
            const active = path === n.to;
            return (
              <Link key={n.to} to={n.to} onClick={onNavigate}
                className={cn("flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors", active ? "bg-sidebar-primary text-sidebar-primary-foreground" : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground")}>
                <n.icon className="h-4 w-4" />
                <span className="flex-1">{n.label}</span>
                <span className="text-[10px] opacity-60">{n.de}</span>
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

function Brand() {
  return (
    <div className="flex items-center gap-2 px-6 py-6">
      <div className="grid h-9 w-9 place-items-center rounded-xl bg-sidebar-primary font-display font-bold text-sidebar-primary-foreground">D</div>
      <div>
        <p className="font-display text-lg font-bold leading-none text-sidebar-accent-foreground">DeutschMeister</p>
        <p className="text-[11px] text-sidebar-foreground/60">A1 · A2 · B1</p>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { state } = useProgress();
  const [open, setOpen] = useState(false);
  const path = useRouterState({ select: (r) => r.location.pathname });

  return (
    <div className="flex min-h-screen w-full">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-sidebar lg:flex">
        <Brand /><SideNav />
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-foreground/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col bg-sidebar">
            <button aria-label="Close menu" onClick={() => setOpen(false)} className="absolute right-3 top-6 text-sidebar-foreground"><X className="h-5 w-5" /></button>
            <Brand /><SideNav onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b bg-background/85 px-4 py-3 backdrop-blur lg:px-8">
          <button aria-label="Open menu" onClick={() => setOpen(true)} className="lg:hidden"><Menu className="h-5 w-5" /></button>
          <p className="font-display font-bold lg:hidden">DeutschMeister</p>
          <div className="ml-auto flex items-center gap-3">
            <LevelSwitch />
            <span className="hidden items-center gap-1 rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground sm:flex"><Sparkles className="h-3.5 w-3.5" />{state.xp} XP</span>
            <span className="flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-xs font-bold text-secondary-foreground"><Flame className="h-3.5 w-3.5 text-warning" />{state.streak}</span>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-6 lg:px-8 lg:pb-10">{children}</main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t bg-card lg:hidden">
        {NAV.filter((n) => MOBILE_NAV.includes(n.to)).map((n) => (
          <Link key={n.to} to={n.to} className={cn("flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px]", path === n.to ? "text-primary-glow font-semibold" : "text-muted-foreground")}>
            <n.icon className="h-5 w-5" />{n.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
