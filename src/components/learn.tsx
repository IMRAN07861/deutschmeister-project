import { useEffect, useState, type ReactNode } from "react";
import { Check, Volume2, X } from "lucide-react";
import { speak } from "@/lib/speech";
import { useProgress } from "@/lib/store";
import type { Quiz } from "@/lib/content";
import { cn } from "@/lib/utils";

export function PageHeader({ title, de, desc, module }: { title: string; de: string; desc: string; module?: string }) {
  const { state, visit } = useProgress();
  useEffect(() => { if (module) visit(module); }, [module, visit]);
  return (
    <div className="mb-6">
      <p className="text-xs font-semibold uppercase tracking-wider text-primary-glow">{de} · Level {state.level}</p>
      <h1 className="mt-1 text-3xl font-bold">{title}</h1>
      <p className="mt-1 text-muted-foreground">{desc}</p>
    </div>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("card p-5", className)}>{children}</div>;
}

export function SpeakButton({ text, label, className }: { text: string; label?: string; className?: string }) {
  const { state } = useProgress();
  return (
    <button onClick={() => speak(text, state.speechRate)} aria-label={`Listen: ${text}`}
      className={cn("inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1.5 text-xs font-semibold text-accent-foreground transition hover:brightness-95", className)}>
      <Volume2 className="h-3.5 w-3.5" />{label}
    </button>
  );
}

export function Btn({ children, variant = "primary", className, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "soft" }) {
  const v = { primary: "bg-primary text-primary-foreground hover:bg-primary/90", ghost: "border bg-card hover:bg-muted", soft: "bg-secondary text-secondary-foreground hover:bg-accent" }[variant];
  return <button {...p} className={cn("inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition disabled:opacity-50", v, className)}>{children}</button>;
}

export function QuizBlock({ quiz, module, itemPrefix = "", xp = 10 }: { quiz: Quiz[]; module: string; itemPrefix?: string; xp?: number }) {
  const { complete } = useProgress();
  const [picked, setPicked] = useState<Record<string, number>>({});
  return (
    <div className="space-y-4">
      {quiz.map((qq) => {
        const p = picked[qq.id];
        return (
          <div key={qq.id}>
            <p className="mb-2 font-medium">{qq.q}</p>
            <div className="flex flex-wrap gap-2">
              {qq.options.map((o, i) => {
                const state = p === undefined ? "" : i === qq.answer ? "border-success bg-success/10 text-success" : p === i ? "border-destructive bg-destructive/10 text-destructive" : "opacity-60";
                return (
                  <button key={o} disabled={p !== undefined}
                    onClick={() => { setPicked((s) => ({ ...s, [qq.id]: i })); if (i === qq.answer) complete(module, itemPrefix + qq.id, xp); }}
                    className={cn("flex items-center gap-1.5 rounded-xl border px-4 py-2 text-sm transition hover:bg-muted", state)}>
                    {p !== undefined && i === qq.answer && <Check className="h-4 w-4" />}
                    {p === i && i !== qq.answer && <X className="h-4 w-4" />}{o}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
      {Object.keys(picked).length > 0 && <button onClick={() => setPicked({})} className="text-xs font-semibold text-primary-glow">Try again</button>}
    </div>
  );
}

export function ProgressBar({ value, className }: { value: number; className?: string }) {
  return <div className={cn("h-2 overflow-hidden rounded-full bg-muted", className)}><div className="h-full rounded-full bg-hero transition-all" style={{ width: `${Math.min(100, value)}%` }} /></div>;
}
