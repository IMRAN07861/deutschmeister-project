import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, Flame, Sparkles, Target, Trophy } from "lucide-react";
import { Card, ProgressBar, SpeakButton } from "@/components/learn";
import { SENTENCES, VOCAB } from "@/lib/content";
import { officialTime, spokenTime } from "@/lib/german-time";
import { NAV } from "@/lib/nav";
import { LEVELS, today, useProgress } from "@/lib/store";
import { seo } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => seo("Dashboard", "Your daily German learning dashboard: word of the day, streak, XP and challenges."),
  component: Dashboard,
});

const dayIndex = () => Math.floor(Date.now() / 86_400_000);

const CHALLENGES = [
  { id: "vocab", label: "Learn 3 new words", to: "/vocabulary", xp: 15 },
  { id: "grammar", label: "Finish a grammar quiz", to: "/grammar", xp: 20 },
  { id: "listen", label: "Do a listening exercise", to: "/listening", xp: 15 },
] as const;

const ACHIEVEMENTS = [
  { id: "first", label: "Erste Schritte", need: (xp: number, s: number) => xp >= 10 },
  { id: "100", label: "100 XP", need: (xp: number) => xp >= 100 },
  { id: "streak3", label: "3-Tage-Serie", need: (_: number, s: number) => s >= 3 },
  { id: "500", label: "Wortmeister · 500 XP", need: (xp: number) => xp >= 500 },
];

function Clock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => { setNow(new Date()); const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  if (!now) return <div className="h-40" />;
  const h = now.getHours(), m = now.getMinutes();
  const date = now.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  return (
    <div>
      <p className="text-sm opacity-80">{date}</p>
      <p className="mt-2 font-display text-5xl font-bold tabular-nums sm:text-6xl">{now.toLocaleTimeString("de-DE")}</p>
      <p className="mt-3 text-lg">Es ist <strong>{spokenTime(h, m)}</strong>.</p>
      <p className="text-sm opacity-75">Offiziell: {officialTime(h, m)}</p>
      <SpeakButton text={`Es ist ${spokenTime(h, m)}. ${date}.`} label="Uhrzeit anhören" className="mt-3 bg-primary-foreground/15 text-primary-foreground" />
    </div>
  );
}

function Dashboard() {
  const { state, doChallenge, update } = useProgress();
  const word = useMemo(() => VOCAB[state.level][dayIndex() % VOCAB[state.level].length]!, [state.level]);
  const sentence = SENTENCES[state.level][dayIndex() % SENTENCES[state.level].length]!;
  const done = state.challengesDone[today()] || [];
  const levelXp = state.xp % 500;
  const last = NAV.find((n) => n.to === state.lastModule) ?? NAV[3]!;
  const modules = NAV.filter((n) => n.to !== "/" && n.group !== "account");
  const count = (to: string) => (state.completed[`${state.level}:${to.slice(1)}`] || []).length;

  return (
    <div className="space-y-6">
      <section className="grid gap-6 lg:grid-cols-3">
        <div className="bg-hero rounded-3xl p-6 text-primary-foreground shadow-card lg:col-span-2">
          <p className="text-sm font-semibold">Hallo, {state.name}! 👋</p>
          <Clock />
        </div>
        <Card className="flex flex-col">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Dein Niveau</p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {LEVELS.map((l) => (
              <button key={l} onClick={() => update({ level: l })} className={cn("rounded-2xl border py-4 font-display text-2xl font-bold transition", state.level === l ? "border-primary-glow bg-accent text-accent-foreground" : "hover:bg-muted")}>{l}</button>
            ))}
          </div>
          <p className="mt-4 text-sm text-muted-foreground">{{ A1: "Anfänger – basics, greetings, everyday words.", A2: "Grundlagen – past tense, daily routines, travel.", B1: "Mittelstufe – opinions, work, Goethe/ÖSD B1." }[state.level]}</p>
          <div className="mt-auto grid grid-cols-2 gap-3 pt-4">
            <div className="rounded-2xl bg-secondary p-3"><Flame className="h-4 w-4 text-warning" /><p className="mt-1 font-display text-2xl font-bold">{state.streak}</p><p className="text-xs text-muted-foreground">Tage Serie</p></div>
            <div className="rounded-2xl bg-secondary p-3"><Sparkles className="h-4 w-4 text-primary-glow" /><p className="mt-1 font-display text-2xl font-bold">{state.xp}</p><p className="text-xs text-muted-foreground">XP gesamt</p></div>
          </div>
        </Card>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <Card>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary-glow">Wort des Tages</p>
          <div className="mt-2 flex items-start justify-between gap-3">
            <div>
              <p className="font-display text-3xl font-bold">{word.article && <span className="text-muted-foreground">{word.article} </span>}{word.de}</p>
              <p className="text-muted-foreground">{word.en}</p>
            </div>
            <SpeakButton text={`${word.article ?? ""} ${word.de}`} label="Hören" />
          </div>
          <p className="mt-4 rounded-xl bg-muted p-3 text-sm italic">„{word.example}“</p>
        </Card>
        <Card>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary-glow">Satz des Tages</p>
          <p className="mt-2 font-display text-xl font-semibold">{sentence.de}</p>
          <p className="mt-1 text-muted-foreground">{sentence.en}</p>
          <SpeakButton text={sentence.de} label="Satz anhören" className="mt-4" />
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <Card>
          <div className="flex items-center gap-2"><Target className="h-4 w-4 text-primary-glow" /><h2 className="font-semibold">Tägliche Aufgaben</h2></div>
          <ul className="mt-4 space-y-2">
            {CHALLENGES.map((c) => {
              const ok = done.includes(c.id);
              return (
                <li key={c.id} className="flex items-center gap-3 rounded-xl border p-3">
                  <button aria-label={`Mark ${c.label} done`} onClick={() => doChallenge(c.id, c.xp)} disabled={ok}
                    className={cn("grid h-6 w-6 place-items-center rounded-full border", ok && "border-success bg-success text-primary-foreground")}>{ok && <Check className="h-3.5 w-3.5" />}</button>
                  <Link to={c.to} className={cn("flex-1 text-sm", ok && "line-through opacity-60")}>{c.label}</Link>
                  <span className="text-xs font-bold text-primary-glow">+{c.xp}</span>
                </li>
              );
            })}
          </ul>
        </Card>
        <Card>
          <h2 className="font-semibold">Lernfortschritt</h2>
          <p className="mt-1 text-sm text-muted-foreground">Rang {Math.floor(state.xp / 500) + 1} · {levelXp}/500 XP</p>
          <ProgressBar value={(levelXp / 500) * 100} className="mt-3" />
          <div className="mt-5 flex items-center gap-2"><Trophy className="h-4 w-4 text-warning" /><h3 className="text-sm font-semibold">Erfolge</h3></div>
          <div className="mt-2 flex flex-wrap gap-2">
            {ACHIEVEMENTS.map((a) => {
              const got = a.need(state.xp, state.streak);
              return <span key={a.id} className={cn("rounded-full px-3 py-1 text-xs font-semibold", got ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground opacity-60")}>{a.label}</span>;
            })}
          </div>
        </Card>
        <div className="bg-hero flex flex-col rounded-3xl p-5 text-primary-foreground shadow-card">
          <p className="text-xs font-semibold uppercase tracking-wider opacity-80">Weiterlernen</p>
          <last.icon className="mt-4 h-8 w-8" />
          <p className="mt-2 font-display text-2xl font-bold">{last.label}</p>
          <p className="text-sm opacity-80">{last.de} · Level {state.level}</p>
          <Link to={last.to} className="mt-auto inline-flex items-center gap-2 self-start rounded-xl bg-primary-foreground px-4 py-2 text-sm font-semibold text-primary">Fortsetzen <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold">Module</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {modules.map((m) => (
            <Link key={m.to} to={m.to} className="card group p-4 transition hover:-translate-y-0.5">
              <m.icon className="h-5 w-5 text-primary-glow" />
              <p className="mt-3 font-semibold">{m.label}</p>
              <p className="text-xs text-muted-foreground">{m.de} · {count(m.to)} erledigt</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
