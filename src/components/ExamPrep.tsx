import { useEffect, useState } from "react";
import { AlertCircle, BookOpen, Clock3, Headphones, Loader2, Mic, PenLine, RefreshCw, Sparkles, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { Btn, Card, ProgressBar } from "@/components/learn";
import { useProgress, today } from "@/lib/store";
import { getRecognizer, speak } from "@/lib/speech";
import { evaluateExamResponse, generateExamTask, type ExamEvaluation, type ExamTask } from "@/lib/ai-exam.server";
import { FullMockExam } from "@/components/FullMockExam";
import type { ExamLevel } from "@/lib/exam-blueprints";

type Exam = "goethe" | "osd";
type Level = "A1" | "A2" | "B1" | "B2";
type Part = "Lesen" | "Hören" | "Schreiben" | "Sprechen";
type Language = "English" | "German" | "Telugu";
type WritingType = "formal" | "informal";

const PARTS: { id: Part; en: string; icon: typeof BookOpen; color: string }[] = [
  { id: "Lesen", en: "Reading", icon: BookOpen, color: "text-sky-600" },
  { id: "Hören", en: "Listening", icon: Headphones, color: "text-violet-600" },
  { id: "Schreiben", en: "Writing", icon: PenLine, color: "text-amber-600" },
  { id: "Sprechen", en: "Speaking", icon: Mic, color: "text-emerald-600" },
];
const LEVELS: Level[] = ["A1", "A2", "B1", "B2"];
const LEVEL_DESC: Record<Level, string> = {
  A1: "Beginner · familiar words and simple everyday communication",
  A2: "Elementary · routine situations and simple connected sentences",
  B1: "Intermediate · independent communication and giving reasons",
  B2: "Upper intermediate · complex texts, detailed opinions and discussions",
};
const FORMAT_NOTE: Record<Exam, string> = {
  goethe: "Goethe-Zertifikat practice · original tasks modelled on the exam style",
  osd: "ÖSD practice · original tasks modelled on the Austrian exam style",
};
const LABELS: Record<Language, { generate: string; submit: string; loading: string }> = {
  English: { generate: "Generate practice task", submit: "Submit answer", loading: "Creating your exam task…" },
  German: { generate: "Übung erstellen", submit: "Antwort abgeben", loading: "Deine Prüfungsaufgabe wird erstellt…" },
  Telugu: { generate: "ప్రాక్టీస్ తయారు చేయండి", submit: "సమాధానం సమర్పించండి", loading: "మీ పరీక్ష ప్రశ్న తయారవుతోంది…" },
};

function PracticeExam({ exam }: { exam: Exam }) {
  const { state, complete, visit } = useProgress();
  const [level, setLevel] = useState<Level>((LEVELS.includes(state.level as Level) ? state.level : "A1") as Level);
  const [part, setPart] = useState<Part>("Lesen");
  const [writingType, setWritingType] = useState<WritingType>("informal");
  const [language, setLanguage] = useState<Language>("English");
  const [timed, setTimed] = useState(true);
  const [task, setTask] = useState<ExamTask | null>(null);
  const [loading, setLoading] = useState(false);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [response, setResponse] = useState("");
  const [evaluation, setEvaluation] = useState<ExamEvaluation | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [listening, setListening] = useState(false);

  const questionCount = task?.questions?.length ?? 0;
  const answeredCount = Object.keys(answers).length;
  const correctCount = task?.questions?.reduce((sum, q, i) => sum + (answers[i] === q.answerIndex ? 1 : 0), 0) ?? 0;
  const quizScore = questionCount ? Math.round((correctCount / questionCount) * 100) : 0;
  const isTextSkill = part === "Schreiben" || part === "Sprechen";

  useEffect(() => { visit(`/${exam}`); }, [exam, visit]);
  useEffect(() => {
    if (!timerRunning || seconds <= 0) return;
    const id = window.setInterval(() => setSeconds((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, seconds]);
  useEffect(() => { if (timerRunning && seconds === 0) setTimerRunning(false); }, [seconds, timerRunning]);
  useEffect(() => () => { if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel(); }, []);

  function resetAttempt() {
    setAnswers({}); setResponse(""); setEvaluation(null); setSubmitted(false); setShowTranscript(false);
  }

  async function createTask() {
    setLoading(true); resetAttempt(); setTask(null); setTimerRunning(false); setSeconds(0);
    try {
      const generated = await generateExamTask({ data: { exam, level, part, explanationLanguage: language, variation: `practice-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, mode: "practice", ...(part === "Schreiben" ? { writingType } : {}) } });
      setTask(generated);
      const duration = Math.max(1, generated.timeLimitMinutes) * 60;
      setSeconds(duration);
      if (timed) setTimerRunning(true);
      toast.success("Your practice task is ready.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not generate the exam task.";
      toast.error(message);
    } finally { setLoading(false); }
  }

  async function submitQuiz() {
    if (!task?.questions?.length) return;
    setSubmitted(true); setTimerRunning(false); setShowTranscript(true);
    complete("exam", `${exam}-${level}-${part}-${today()}`, 25);
    toast.success(`Result: ${correctCount}/${questionCount} correct · ${quizScore}%`);
  }

  async function submitWrittenOrSpoken() {
    if (!task || response.trim().length < 5) { toast.error("Please write or record a little more before submitting."); return; }
    setLoading(true); setTimerRunning(false);
    try {
      const promptText = part === "Schreiben" ? task.writingPrompt || task.instructions : (task.speakingPrompts || []).join("\n");
      const result = await evaluateExamResponse({ data: { exam, level, part: part as "Schreiben" | "Sprechen", ...(part === "Schreiben" ? { writingType } : {}), prompt: promptText, requiredPoints: task.requiredPoints ?? [], response: response.trim(), explanationLanguage: language } });
      setEvaluation(result); setSubmitted(true); setShowTranscript(true);
      complete("exam", `${exam}-${level}-${part}-${today()}`, 30);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Feedback could not be generated. Please try again.");
    } finally { setLoading(false); }
  }

  function startMicrophone() {
    const recognizer = getRecognizer();
    if (!recognizer) { toast.error("Speech recognition is not available in this browser. Please type your answer or try Chrome."); return; }
    recognizer.onresult = (event: any) => {
      const transcript = event?.results?.[0]?.[0]?.transcript;
      if (transcript) setResponse((current) => current ? `${current} ${transcript}` : transcript);
    };
    recognizer.onerror = () => { setListening(false); toast.error("Microphone recognition failed. You can type your answer instead."); };
    recognizer.onend = () => setListening(false);
    try { setListening(true); recognizer.start(); } catch { setListening(false); toast.error("Could not start the microphone. Check browser permissions."); }
  }

  const timerText = `${Math.floor(seconds / 60).toString().padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;
  const progress = task?.questions?.length ? (answeredCount / task.questions.length) * 100 : response.trim() ? 35 : 0;

  return (
    <>
      <div className="mb-6"><p className="text-xs font-semibold uppercase tracking-wider text-primary-glow">Prüfungsvorbereitung · {level} · {exam.toUpperCase()}</p><h1 className="mt-1 text-3xl font-bold">{exam === "goethe" ? "Goethe-Zertifikat" : "ÖSD Zertifikat"} Exam Center</h1><p className="mt-1 text-muted-foreground">Learn, practise and test all four exam skills with your AI examiner.</p></div>

      <Card className="mb-5 overflow-hidden border-primary/20 bg-gradient-to-br from-primary/10 via-card to-card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="max-w-2xl">
            <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary"><Sparkles className="h-3.5 w-3.5" /> AI EXAM COACH</div>
            <h2 className="text-2xl font-bold">Prepare with purpose. Perform with confidence.</h2>
            <p className="mt-2 text-sm text-muted-foreground">Original AI-generated practice tasks, skill-by-skill feedback and timed simulations from A1 to B2.</p>
          </div>
          <div className="rounded-2xl border bg-background/80 px-4 py-3 text-right">
            <p className="text-xs text-muted-foreground">Selected exam</p><p className="font-bold">{exam === "goethe" ? "Goethe" : "ÖSD"}</p>
            <p className="mt-1 text-xs text-muted-foreground">4 skills · 4 levels</p>
          </div>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-5">
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><h2 className="text-lg font-bold">1. Choose your exam level</h2><p className="text-sm text-muted-foreground">The task difficulty and language are adapted to your selection.</p></div>
              <select aria-label="Explanation language" value={language} onChange={(e) => setLanguage(e.target.value as Language)} className="rounded-xl border bg-background px-3 py-2 text-sm"><option>English</option><option>German</option><option>Telugu</option></select>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {LEVELS.map((item) => <button key={item} onClick={() => { setLevel(item); setTask(null); resetAttempt(); setTimerRunning(false); }} className={`rounded-xl border p-3 text-left transition ${level === item ? "border-primary bg-primary/10 ring-1 ring-primary" : "bg-background hover:bg-muted"}`}><span className="text-xl font-extrabold">{item}</span><span className="mt-1 block text-xs text-muted-foreground">{item === "A1" ? "Beginner" : item === "A2" ? "Elementary" : item === "B1" ? "Intermediate" : "Advanced"}</span></button>)}
            </div>
            <p className="mt-3 text-sm text-muted-foreground">{LEVEL_DESC[level]}</p>
          </Card>

          <Card>
            <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-bold">2. Choose an exam skill</h2><p className="text-sm text-muted-foreground">Practise each part separately before attempting a complete mock exam.</p></div><span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold">{level} · {exam.toUpperCase()}</span></div>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {PARTS.map(({ id, en, icon: Icon, color }) => <button key={id} onClick={() => { setPart(id); setTask(null); resetAttempt(); setTimerRunning(false); }} className={`rounded-xl border p-3 text-left transition ${part === id ? "border-primary bg-primary/10 ring-1 ring-primary" : "bg-background hover:bg-muted"}`}><Icon className={`mb-2 h-5 w-5 ${color}`} /><span className="block font-bold">{id}</span><span className="text-xs text-muted-foreground">{en}</span></button>)}
            </div>
          </Card>

          <Card>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><h2 className="text-lg font-bold">3. Practice settings</h2><p className="text-sm text-muted-foreground">Timed mode simulates exam pressure. Turn it off while learning.</p></div>
              <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={timed} onChange={(e) => setTimed(e.target.checked)} className="h-4 w-4 accent-primary" /> Timed practice</label>
            </div>
            {part === "Schreiben" && <div className="mt-4 rounded-xl border bg-background p-3">
              <p className="mb-2 text-sm font-semibold">Choose your email type</p>
              <div className="grid gap-2 sm:grid-cols-2">
                <button type="button" onClick={() => { setWritingType("formal"); setTask(null); resetAttempt(); setTimerRunning(false); }} className={`rounded-xl border p-3 text-left ${writingType === "formal" ? "border-primary bg-primary/10 ring-1 ring-primary" : "hover:bg-muted"}`}>
                  <span className="block font-bold">Formelle E-Mail</span><span className="text-xs text-muted-foreground">Formal · Sie · Sehr geehrte … · Mit freundlichen Grüßen</span>
                </button>
                <button type="button" onClick={() => { setWritingType("informal"); setTask(null); resetAttempt(); setTimerRunning(false); }} className={`rounded-xl border p-3 text-left ${writingType === "informal" ? "border-primary bg-primary/10 ring-1 ring-primary" : "hover:bg-muted"}`}>
                  <span className="block font-bold">Informelle E-Mail</span><span className="text-xs text-muted-foreground">Informal · du · Hallo/Liebe … · Viele Grüße</span>
                </button>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">Generate and practise formal and informal tasks separately. You can switch types at any time before generating a task.</p>
            </div>}
            <div className="mt-4 flex flex-wrap items-center gap-3"><Btn onClick={createTask} disabled={loading}><Sparkles className="h-4 w-4" />{loading ? LABELS[language].loading : LABELS[language].generate}</Btn>{task && <Btn variant="ghost" onClick={createTask} disabled={loading}><RefreshCw className="h-4 w-4" /> New task</Btn>}</div>
            <p className="mt-3 text-xs text-muted-foreground">{FORMAT_NOTE[exam]}. These are original practice activities, not official exam papers or guaranteed replicas.</p>
          </Card>

          {loading && !task && <Card><div className="flex items-center gap-3 py-5"><Loader2 className="h-5 w-5 animate-spin text-primary" /><div><p className="font-semibold">{LABELS[language].loading}</p><p className="text-sm text-muted-foreground">Preparing a level-appropriate {part} exercise.</p></div></div></Card>}

          {task && <Card>
            <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-primary">{exam.toUpperCase()} · {level} · {part}</p><h2 className="mt-1 text-xl font-bold">{task.title}</h2><p className="mt-2 text-sm text-muted-foreground">{task.instructions}</p></div><div className={`rounded-xl border px-3 py-2 text-right ${seconds === 0 && timed ? "border-destructive text-destructive" : ""}`}><div className="flex items-center gap-1 text-xs text-muted-foreground"><Clock3 className="h-3.5 w-3.5" />{timed ? "Time left" : "Suggested time"}</div><p className="font-mono text-xl font-bold">{timed ? timerText : `${task.timeLimitMinutes} min`}</p></div></div>
            {timed && seconds === 0 && <p className="mt-3 rounded-lg bg-destructive/10 p-2 text-sm text-destructive">Time is up. Submit your answers to see your result.</p>}
            <div className="mt-4"><div className="mb-1 flex justify-between text-xs text-muted-foreground"><span>Attempt progress</span><span>{isTextSkill ? (response.trim() ? "Response started" : "Not started") : `${answeredCount}/${questionCount} answered`}</span></div><ProgressBar value={progress} /></div>

            {part === "Lesen" && <div className="mt-5 rounded-xl bg-muted/60 p-4"><h3 className="mb-2 font-semibold">Lesetext</h3><p className="whitespace-pre-wrap leading-7">{task.passage}</p></div>}
            {part === "Hören" && <div className="mt-5 rounded-xl bg-muted/60 p-4"><h3 className="font-semibold">Hörtext</h3><p className="mt-1 text-sm text-muted-foreground">Listen carefully. The transcript stays hidden until you submit your answers.</p><div className="mt-3 flex flex-wrap gap-2"><Btn onClick={() => { if (!task.audioScript || !speak(task.audioScript, state.speechRate)) toast.error("Audio playback is not supported in this browser."); }}><Volume2 className="h-4 w-4" /> Play audio</Btn><Btn variant="ghost" onClick={() => { if (task.audioScript) speak(task.audioScript, Math.max(0.65, state.speechRate - 0.15)); }}><Volume2 className="h-4 w-4" /> Play slowly</Btn></div>{showTranscript && <div className="mt-4 border-t pt-3"><p className="mb-1 text-xs font-semibold uppercase text-muted-foreground">Transcript</p><p className="leading-7">{task.audioScript}</p></div>}</div>}

            {task.questions?.length ? (
              <div className="mt-5 space-y-5">
                {task.questions.map((q, index) => (
                  <div key={`${index}-${q.question}`}>
                    <p className="mb-2 font-semibold">{index + 1}. {q.question}</p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {q.options.map((option, optionIndex) => {
                        const picked = answers[index] === optionIndex;
                        const correct = submitted && q.answerIndex === optionIndex;
                        const wrong = submitted && picked && !correct;
                        return (
                          <button key={option} disabled={submitted} onClick={() => setAnswers((current) => ({ ...current, [index]: optionIndex }))} className={`rounded-xl border p-3 text-left text-sm transition ${correct ? "border-emerald-500 bg-emerald-500/10" : wrong ? "border-destructive bg-destructive/10" : picked ? "border-primary bg-primary/10" : "hover:bg-muted"}`}>
                            {option}
                          </button>
                        );
                      })}
                    </div>
                    {submitted && (
                      <div className="mt-3 space-y-2 rounded-xl bg-muted/70 p-3 text-sm">
                        <p className="font-semibold">{answers[index] === q.answerIndex ? "✓ Correct answer" : "✗ Not quite — let's understand why"}</p>
                        <p><strong>Your answer:</strong> {q.options[answers[index]]}</p>
                        <p><strong>Correct answer:</strong> {q.options[q.answerIndex]}</p>
                        <div><p className="font-semibold">Explanation</p><p className="mt-1 leading-6">{q.explanation}</p></div>
                        {q.optionExplanations?.length ? (
                          <div className="border-t pt-2">
                            <p className="mb-1 font-semibold">Why each option is right or wrong</p>
                            <ul className="space-y-1">
                              {q.optionExplanations.map((reason, optionIndex) => (
                                <li key={optionIndex} className={optionIndex === q.answerIndex ? "text-emerald-700" : "text-muted-foreground"}>
                                  <strong>{String.fromCharCode(65 + optionIndex)}. {q.options[optionIndex]}:</strong> {reason}
                                </li>
                              ))}
                            </ul>
                          </div>
                        ) : null}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : null}

            {(part === "Schreiben" || part === "Sprechen") && <div className="mt-5 space-y-4">
              {part === "Schreiben" ? <div className="rounded-xl bg-muted/60 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">Schreibaufgabe · Übungsfokus: {writingType === "formal" ? "formal" : "informal"}</h3><span className="rounded-full bg-background px-2 py-1 text-xs font-semibold">{writingType === "formal" ? "FORMAL" : "INFORMAL"}</span></div><p className="mt-2 leading-7">{task.writingPrompt}</p><p className="mt-3 text-xs text-muted-foreground">Follow the exact writing instructions above. Use an email greeting and closing only when the task asks for an email.</p></div> : <div className="rounded-xl bg-muted/60 p-4"><h3 className="font-semibold">Sprechaufgabe</h3><ol className="mt-2 list-decimal space-y-2 pl-5">{task.speakingPrompts?.map((item) => <li key={item}>{item}</li>)}</ol><p className="mt-3 text-xs text-muted-foreground">Speak in German. Browser speech recognition may vary; you can always type your response.</p></div>}
              {task.requiredPoints?.length ? <div><p className="mb-2 text-sm font-semibold">Include these points</p><ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">{task.requiredPoints.map((point) => <li key={point}>{point}</li>)}</ul></div> : null}
              {part === "Sprechen" && <Btn variant="ghost" onClick={startMicrophone} disabled={listening}><Mic className="h-4 w-4" />{listening ? "Listening… speak now" : "Record answer"}</Btn>}
              <textarea value={response} onChange={(e) => setResponse(e.target.value)} rows={part === "Schreiben" ? 10 : 6} disabled={submitted} placeholder={part === "Schreiben" ? "Schreiben Sie Ihre Antwort hier…" : "Type your spoken answer here, or use the microphone…"} className="w-full rounded-xl border bg-background p-3 leading-7 outline-none focus:ring-2 focus:ring-primary/30" />
              <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground"><span>{response.trim() ? response.trim().split(/\s+/).length : 0} words</span><span>Write in German for the most useful feedback.</span></div>
            </div>}

            <div className="mt-5 flex flex-wrap gap-2">{!submitted && (task.questions?.length ? <Btn onClick={submitQuiz} disabled={answeredCount !== questionCount}>Submit answers</Btn> : <Btn onClick={submitWrittenOrSpoken} disabled={loading || response.trim().length < 5}>{loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null} {LABELS[language].submit}</Btn>)}<Btn variant="ghost" onClick={resetAttempt}>Reset answers</Btn></div>

            {submitted && task.questions?.length ? <div className="mt-5 rounded-xl border border-primary/20 bg-primary/5 p-4"><p className="text-sm font-semibold">Your result</p><p className="mt-1 text-3xl font-extrabold">{quizScore}%</p><p className="text-sm text-muted-foreground">{correctCount} of {questionCount} answers correct. Review the explanations above, then try another task.</p></div> : null}
            {evaluation && part === "Schreiben" && <div className="mt-5 rounded-xl border bg-background p-4">
              <p className="mb-2 font-semibold">Your submitted email</p>
              <p className="whitespace-pre-wrap text-sm leading-7">{response}</p>
            </div>}
            {evaluation && <div className="mt-5 space-y-4 rounded-xl border border-primary/20 bg-primary/5 p-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-semibold">AI examiner feedback</p><p className="text-sm text-muted-foreground">{evaluation.summary}</p></div><div className="rounded-xl bg-background px-4 py-2 text-center"><p className="text-2xl font-extrabold">{evaluation.score}/100</p><p className="text-xs capitalize text-muted-foreground">{evaluation.result.replaceAll("_", " ")}</p></div></div><div className="grid gap-3 sm:grid-cols-2"><div><p className="mb-2 font-semibold">Strengths</p><ul className="list-disc space-y-1 pl-5 text-sm">{evaluation.strengths.map((s) => <li key={s}>{s}</li>)}</ul></div><div><p className="mb-2 font-semibold">Improve next</p><ul className="list-disc space-y-1 pl-5 text-sm">{evaluation.improvements.map((s) => <li key={s}>{s}</li>)}</ul></div></div>{evaluation.criterionFeedback.length > 0 && <div><p className="mb-2 font-semibold">How your answer was assessed</p><div className="grid gap-2 sm:grid-cols-2">{evaluation.criterionFeedback.map((item, i) => <div key={`${item.criterion}-${i}`} className="rounded-lg bg-background p-3 text-sm"><div className="flex items-center justify-between gap-2"><strong>{item.criterion}</strong><span className="font-semibold">{item.score}/100</span></div><p className="mt-1 text-muted-foreground">{item.feedback}</p></div>)}</div></div>}{evaluation.requiredPointFeedback.length > 0 && <div><p className="mb-2 font-semibold">Required points checklist</p><div className="space-y-2">{evaluation.requiredPointFeedback.map((item, i) => <div key={`${item.point}-${i}`} className="rounded-lg bg-background p-3 text-sm"><div className="flex flex-wrap items-center justify-between gap-2"><strong>{item.point}</strong><span className={`rounded-full px-2 py-1 text-xs font-semibold ${item.status === "met" ? "bg-emerald-500/10 text-emerald-700" : item.status === "partial" ? "bg-amber-500/10 text-amber-700" : "bg-destructive/10 text-destructive"}`}>{item.status === "met" ? "Completed" : item.status === "partial" ? "Partly completed" : "Missing"}</span></div>{item.evidence && <p className="mt-1"><strong>Evidence:</strong> {item.evidence}</p>}<p className="mt-1 text-muted-foreground">{item.explanation}</p></div>)}</div></div>}{evaluation.corrections.length > 0 && <div><p className="mb-2 font-semibold">{part === "Schreiben" ? "Your email: mistakes, corrections and explanations" : "Corrections — learn from each mistake"}</p><div className="space-y-2">{evaluation.corrections.map((c, i) => <div key={`${c.original}-${i}`} className="rounded-lg bg-background p-3 text-sm"><p className="text-destructive line-through">{c.original}</p><p className="font-semibold text-emerald-700">{c.corrected}</p><p className="mt-1 text-muted-foreground">{c.reason}</p></div>)}</div></div>}{evaluation.learningNotes.length > 0 && <div><p className="mb-2 font-semibold">Mini-lessons for next time</p><ul className="list-disc space-y-1 pl-5 text-sm">{evaluation.learningNotes.map((note, i) => <li key={i}>{note}</li>)}</ul></div>}<div><p className="mb-2 font-semibold">Improved example</p><p className="whitespace-pre-wrap rounded-lg bg-background p-3 text-sm leading-7">{evaluation.improvedAnswer}</p></div>{part === "Sprechen" && <p className="text-xs text-muted-foreground">This assessment is based on the transcript, not pronunciation, fluency audio or accent.</p>}</div>}
          </Card>}
        </div>

        <aside className="space-y-5">
          <Card><h2 className="font-bold">Your exam checklist</h2><div className="mt-3 space-y-3">{PARTS.map(({ id, en, icon: Icon }) => <div key={id} className="flex items-center gap-3"><div className="rounded-lg bg-secondary p-2"><Icon className="h-4 w-4" /></div><div className="flex-1"><p className="text-sm font-semibold">{id}</p><p className="text-xs text-muted-foreground">{en}</p></div>{part === id ? <span className="text-xs font-semibold text-primary">Selected</span> : <button onClick={() => { setPart(id); setTask(null); resetAttempt(); setTimerRunning(false); }} className="text-xs font-semibold text-primary">Open</button>}</div>)}</div></Card>
          <Card><div className="flex items-center gap-2"><AlertCircle className="h-4 w-4 text-primary" /><h2 className="font-bold">Know before you practise</h2></div><ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-muted-foreground"><li>Each generated task is original practice material, not an official exam paper.</li><li>Official exam timing, task counts and pass criteria can vary by level and exam provider.</li><li>Use Full Mock Exam to complete all four skills in sequence with the published adult section timings.</li><li>Listening uses your browser's German text-to-speech voice. Audio quality depends on the device.</li></ul></Card>
          <Card><h2 className="font-bold">AI examiner rules</h2><p className="mt-2 text-sm text-muted-foreground">Writing and speaking feedback is formative. Speaking is assessed from your transcript; pronunciation is not scored. Always compare final exam readiness with the current official provider requirements.</p></Card>
        </aside>
      </div>
    </>
  );
}


export function ExamPrep({ exam }: { exam: Exam }) {
  const { state } = useProgress();
  const initialLevel = LEVELS.includes(state.level as Level) ? (state.level as Level) : "A1";
  const [mode, setMode] = useState<"practice" | "mock">("practice");
  const [mockLevel, setMockLevel] = useState<ExamLevel>(initialLevel);
  const [mockLanguage, setMockLanguage] = useState<Language>("English");

  return (
    <div className="space-y-5">
      <Card className="border-primary/20">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><p className="text-xs font-semibold uppercase tracking-wide text-primary">{exam.toUpperCase()} · Adult exam preparation</p><h2 className="text-lg font-bold">Choose your exam mode</h2><p className="text-sm text-muted-foreground">Practise one skill at a time or complete all four sections in a timed mock.</p></div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setMode("practice")} className={`rounded-xl border px-4 py-2 text-sm font-semibold ${mode === "practice" ? "border-primary bg-primary/10 text-primary" : "hover:bg-muted"}`}>Practice Mode</button>
            <button type="button" onClick={() => setMode("mock")} className={`rounded-xl border px-4 py-2 text-sm font-semibold ${mode === "mock" ? "border-primary bg-primary/10 text-primary" : "hover:bg-muted"}`}>Full Mock Exam</button>
          </div>
        </div>
        {mode === "mock" && <div className="mt-4 flex flex-wrap items-center gap-3 border-t pt-4">
          <label className="text-sm font-semibold" htmlFor="mock-level">Exam level</label>
          <select id="mock-level" value={mockLevel} onChange={(event) => setMockLevel(event.target.value as ExamLevel)} className="rounded-xl border bg-background px-3 py-2 text-sm">
            {LEVELS.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <label className="text-sm font-semibold" htmlFor="mock-language">Feedback language</label>
          <select id="mock-language" value={mockLanguage} onChange={(event) => setMockLanguage(event.target.value as Language)} className="rounded-xl border bg-background px-3 py-2 text-sm"><option>English</option><option>German</option><option>Telugu</option></select>
        </div>}
      </Card>
      {mode === "practice" ? <PracticeExam exam={exam} /> : <FullMockExam key={`${exam}-${mockLevel}`} exam={exam} level={mockLevel} language={mockLanguage} onExit={() => setMode("practice")} />}
    </div>
  );
}
