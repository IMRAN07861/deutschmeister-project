import { useEffect, useMemo, useState } from "react";
import { AlertCircle, BookOpen, CheckCircle2, Clock3, Headphones, Loader2, Mic, PenLine, Play, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { Btn, Card, ProgressBar } from "@/components/learn";
import { useProgress, today } from "@/lib/store";
import { speak } from "@/lib/speech";
import { evaluateExamResponse, generateExamTask, type ExamEvaluation, type ExamTask } from "@/lib/ai-exam.server";
import { getExamBlueprint, type ExamLevel, type ExamProvider, type ExamSkill } from "@/lib/exam-blueprints";

type Language = "English" | "German" | "Telugu";
type SectionResult = { skill: ExamSkill; score: number; label: string };
const SKILLS: ExamSkill[] = ["Lesen", "Hören", "Schreiben", "Sprechen"];
const ICONS = { Lesen: BookOpen, Hören: Headphones, Schreiben: PenLine, Sprechen: Mic };

export function FullMockExam({ exam, level, language, onExit }: { exam: ExamProvider; level: ExamLevel; language: Language; onExit: () => void }) {
  const { state, complete } = useProgress();
  const blueprint = useMemo(() => getExamBlueprint(exam, level), [exam, level]);
  const [sectionIndex, setSectionIndex] = useState(0);
  const [task, setTask] = useState<ExamTask | null>(null);
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [response, setResponse] = useState("");
  const [evaluation, setEvaluation] = useState<ExamEvaluation | null>(null);
  const [sectionSubmitted, setSectionSubmitted] = useState(false);
  const [results, setResults] = useState<SectionResult[]>([]);
  const [showTranscript, setShowTranscript] = useState(false);
  const [sessionId, setSessionId] = useState(() => `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`);

  const skill = SKILLS[sectionIndex];
  const profile = blueprint.skills[skill];
  const questions = task?.questions ?? [];
  const correct = questions.reduce((total, question, index) => total + (answers[index] === question.answerIndex ? 1 : 0), 0);
  const quizScore = questions.length ? Math.round((correct / questions.length) * 100) : 0;
  const timerText = `${Math.floor(seconds / 60).toString().padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;
  const completed = results.length === SKILLS.length;

  useEffect(() => {
    if (!started || sectionSubmitted || seconds <= 0) return;
    const timer = window.setInterval(() => setSeconds((current) => Math.max(0, current - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [started, sectionSubmitted, seconds]);

  async function beginSection() {
    setLoading(true);
    setTask(null);
    setAnswers({});
    setResponse("");
    setEvaluation(null);
    setSectionSubmitted(false);
    setShowTranscript(false);
    try {
      const generated = await generateExamTask({ data: {
        exam, level, part: skill, explanationLanguage: language,
        variation: `${sessionId}-${skill}-${sectionIndex}`,
        mode: "mock",
        writingType: "formal",
      } });
      setTask(generated);
      setSeconds(profile.minutes * 60);
      setStarted(true);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not create this exam section.";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  async function submitSection() {
    if (!task) return;
    setSectionSubmitted(true);
    setShowTranscript(true);
    let score = quizScore;
    let label = `${correct}/${questions.length} correct`;
    if (skill === "Schreiben" || skill === "Sprechen") {
      if (response.trim().length < 5) {
        setSectionSubmitted(false);
        toast.error("Please enter your response before submitting this section.");
        return;
      }
      setLoading(true);
      try {
        const feedback = await evaluateExamResponse({ data: {
          exam, level, part: skill, prompt: skill === "Schreiben" ? task.writingPrompt || task.instructions : (task.speakingPrompts ?? []).join("\n"),
          requiredPoints: task.requiredPoints ?? [], response: response.trim(), explanationLanguage: language,
        } });
        setEvaluation(feedback);
        score = feedback.score;
        label = `${feedback.score}/100 AI formative score`;
      } catch (error) {
        setSectionSubmitted(false);
        toast.error(error instanceof Error ? error.message : "Could not evaluate this section. Please try again.");
        return;
      } finally {
        setLoading(false);
      }
    } else if (questions.length === 0) {
      setSectionSubmitted(false);
      toast.error("This generated section has no questions. Please regenerate it.");
      return;
    }
    setResults((current) => [...current.filter((item) => item.skill !== skill), { skill, score, label }]);
    if (sectionIndex === SKILLS.length - 1) complete("exam", `${exam}-${level}-full-mock-${today()}`, 50);
  }

  function nextSection() {
    setSectionIndex((current) => current + 1);
    setTask(null);
    setStarted(false);
    setSeconds(0);
    setAnswers({});
    setResponse("");
    setEvaluation(null);
    setSectionSubmitted(false);
    setShowTranscript(false);
  }

  const overallScore = results.length ? Math.round(results.reduce((sum, item) => sum + item.score, 0) / results.length) : 0;

  if (completed) {
    return <Card className="space-y-5">
      <div className="text-center"><div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-700"><CheckCircle2 className="h-7 w-7" /></div><p className="text-sm font-semibold uppercase tracking-wide text-primary">Mock exam complete</p><h2 className="mt-1 text-3xl font-extrabold">{overallScore}%</h2><p className="mt-1 text-sm text-muted-foreground">Practice estimate across all four skills — not an official certificate result.</p></div>
      <div className="space-y-2">{results.map((item) => <div key={item.skill} className="flex items-center justify-between rounded-xl border p-3"><span className="font-semibold">{item.skill}</span><span className="text-sm text-muted-foreground">{item.label}</span></div>)}</div>
      <div className="flex flex-wrap gap-2"><Btn onClick={onExit}>Back to exam centre</Btn><Btn variant="ghost" onClick={() => { setSectionIndex(0); setTask(null); setStarted(false); setSeconds(0); setAnswers({}); setResponse(""); setEvaluation(null); setSectionSubmitted(false); setResults([]); setShowTranscript(false); setSessionId(`${Date.now()}-${Math.random().toString(36).slice(2, 9)}`); }}>Start a fresh mock</Btn></div>
    </Card>;
  }

  const Icon = ICONS[skill];
  return <div className="space-y-5">
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-primary">{blueprint.title} · Adult format</p><h2 className="mt-1 text-xl font-bold">Full Mock Exam</h2><p className="mt-1 text-sm text-muted-foreground">Complete all four skills in sequence. You cannot review or change a section after submitting it.</p><p className="mt-2 text-xs text-muted-foreground">{blueprint.structureNote}</p></div><div className="rounded-xl border px-3 py-2 text-right"><p className="text-xs text-muted-foreground">Progress</p><p className="font-bold">{results.length}/4 sections</p></div></div>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">{SKILLS.map((item, index) => { const SkillIcon = ICONS[item]; const done = results.some((result) => result.skill === item); return <div key={item} className={`rounded-xl border p-3 ${index === sectionIndex ? "border-primary bg-primary/10" : done ? "border-emerald-500/40 bg-emerald-500/5" : "bg-muted/30"}`}><div className="flex items-center justify-between"><SkillIcon className="h-4 w-4" />{done && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}</div><p className="mt-2 text-sm font-bold">{item}</p><p className="text-xs text-muted-foreground">{blueprint.skills[item].minutes} min</p></div>; })}</div>
      <ProgressBar value={(results.length / 4) * 100} />
    </Card>

    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3"><div><div className="flex items-center gap-2"><Icon className="h-5 w-5 text-primary" /><h3 className="text-lg font-bold">{skill} — {profile.minutes} minutes</h3></div><p className="mt-1 text-sm text-muted-foreground">{profile.format}</p></div>{started && <div className={`rounded-xl border px-3 py-2 ${seconds === 0 && !sectionSubmitted ? "border-destructive text-destructive" : ""}`}><div className="flex items-center gap-1 text-xs text-muted-foreground"><Clock3 className="h-3.5 w-3.5" />Time remaining</div><p className="font-mono text-xl font-bold">{timerText}</p></div>}</div>
      <div className="mt-3 rounded-xl bg-muted/50 p-3 text-sm"><p className="font-semibold">Official task format</p><p className="mt-1">{profile.tasks}</p></div>
      {!task && <div className="mt-4"><p className="text-sm text-muted-foreground">When you start this section, its timer begins. The next section is generated only when you reach it, reducing unnecessary AI requests.</p><Btn className="mt-3" onClick={beginSection} disabled={loading}><Play className="h-4 w-4" />{loading ? "Preparing section…" : `Start ${skill}`}</Btn></div>}
      {loading && !task && <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Creating an original task for {exam.toUpperCase()} {level}…</div>}
      {task && <div className="mt-5 space-y-4">
        <div><h4 className="font-bold">{task.title}</h4><p className="mt-1 text-sm text-muted-foreground">{task.instructions}</p></div>
        {skill === "Lesen" && <div className="rounded-xl bg-muted/50 p-4"><p className="mb-2 font-semibold">Lesetext</p><p className="whitespace-pre-wrap text-sm leading-7">{task.passage}</p></div>}
        {skill === "Hören" && <div className="rounded-xl bg-muted/50 p-4"><p className="font-semibold">Hörtext</p><p className="mt-1 text-sm text-muted-foreground">Listen to the recording. The transcript is revealed after submission.</p><Btn className="mt-3" onClick={() => { if (!task.audioScript || !speak(task.audioScript, state.speechRate)) toast.error("Audio playback is not available in this browser."); }}><Volume2 className="h-4 w-4" />Play audio</Btn>{showTranscript && <p className="mt-3 border-t pt-3 text-sm leading-7">{task.audioScript}</p>}</div>}
        {questions.length > 0 && <div className="space-y-4">{questions.map((question, index) => <div key={`${index}-${question.question}`}><p className="mb-2 text-sm font-semibold">{index + 1}. {question.question}</p><div className="grid gap-2 sm:grid-cols-2">{question.options.map((option, optionIndex) => <button key={option} disabled={sectionSubmitted} onClick={() => setAnswers((current) => ({ ...current, [index]: optionIndex }))} className={`rounded-xl border p-3 text-left text-sm ${answers[index] === optionIndex ? "border-primary bg-primary/10" : "hover:bg-muted"}`}>{option}</button>)}</div>{sectionSubmitted && <p className="mt-2 text-xs text-muted-foreground">Correct answer: {question.options[question.answerIndex]} — {question.explanation}</p>}</div>)}</div>}
        {(skill === "Schreiben" || skill === "Sprechen") && <div className="space-y-3">{skill === "Schreiben" ? <div className="rounded-xl bg-muted/50 p-4"><p className="font-semibold">Schreibaufgabe</p><p className="mt-2 whitespace-pre-wrap text-sm leading-7">{task.writingPrompt}</p>{task.requiredPoints?.length ? <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted-foreground">{task.requiredPoints.map((point) => <li key={point}>{point}</li>)}</ul> : null}</div> : <div className="rounded-xl bg-muted/50 p-4"><p className="font-semibold">Sprechaufgabe</p><ol className="mt-2 list-decimal space-y-2 pl-5 text-sm">{task.speakingPrompts?.map((prompt) => <li key={prompt}>{prompt}</li>)}</ol></div>}<textarea rows={skill === "Schreiben" ? 10 : 7} value={response} disabled={sectionSubmitted} onChange={(event) => setResponse(event.target.value)} placeholder={skill === "Schreiben" ? "Schreiben Sie Ihre Antwort hier…" : "Type your speaking response here…"} className="w-full rounded-xl border bg-background p-3 leading-7 outline-none focus:ring-2 focus:ring-primary/30" /><p className="text-xs text-muted-foreground">{response.trim() ? response.trim().split(/\s+/).length : 0} words. Speaking is evaluated from the transcript, not pronunciation.</p></div>}
        {!sectionSubmitted ? <Btn onClick={submitSection} disabled={loading || (questions.length > 0 && Object.keys(answers).length !== questions.length) || ((skill === "Schreiben" || skill === "Sprechen") && response.trim().length < 5)}>{loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}Submit {skill} section</Btn> : <div className="space-y-3 rounded-xl border border-primary/20 bg-primary/5 p-4"><div className="flex items-center justify-between"><p className="font-bold">Section submitted</p><p className="text-xl font-extrabold">{skill === "Schreiben" || skill === "Sprechen" ? evaluation?.score ?? 0 : quizScore}%</p></div>{evaluation && <div className="space-y-2 text-sm"><p>{evaluation.summary}</p><div><strong>Strengths</strong><ul className="list-disc pl-5">{evaluation.strengths.map((item) => <li key={item}>{item}</li>)}</ul></div><div><strong>Next improvements</strong><ul className="list-disc pl-5">{evaluation.improvements.map((item) => <li key={item}>{item}</li>)}</ul></div><p className="font-semibold">Improved example</p><p className="whitespace-pre-wrap rounded-lg bg-background p-3">{evaluation.improvedAnswer}</p></div>}<Btn onClick={nextSection}>{sectionIndex === 3 ? "Finish mock exam" : `Continue to ${SKILLS[sectionIndex + 1]}`}</Btn></div>}
        {seconds === 0 && !sectionSubmitted && <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">Time is up. Submit your current answers to continue.</p>}
      </div>}
    </Card>
    <Card className="flex items-start gap-2"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><p className="text-xs text-muted-foreground">This is an original AI-generated practice simulation aligned to the published adult exam structure and section timing. It is not an official paper: the exact number and weighting of tasks, official audio, human speaking interaction and provider scoring criteria are not fully reproduced. Use official model papers for final preparation.</p></Card>
  </div>;
}
