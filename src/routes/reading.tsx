import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { BookOpen, CheckCircle2, ChevronDown, ChevronUp, Languages, Loader2, Sparkles, Volume2 } from "lucide-react";
import { Btn, Card, PageHeader, QuizBlock, SpeakButton } from "@/components/learn";
import { READING } from "@/lib/content";
import { generateAIReading, type AIReading } from "@/lib/ai-reading.server";
import { useProgress } from "@/lib/store";
import { speak } from "@/lib/speech";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/reading")({
  head: () => seo("Reading Practice", "German reading practice with AI-generated passages, vocabulary and comprehension feedback."),
  component: Page,
});

const TOPICS = ["Daily life", "Family and friends", "Food and shopping", "Travel and transport", "Work and education", "Health and appointments", "Environment", "Technology and society"];

function Page() {
  const { state, complete } = useProgress();
  const [mode, setMode] = useState<"library" | "ai">("ai");
  const [topic, setTopic] = useState(TOPICS[0]);
  const [language, setLanguage] = useState<"English" | "German" | "Telugu">("English");
  const [reading, setReading] = useState<AIReading | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [showTranslation, setShowTranslation] = useState(false);
  const [showVocabulary, setShowVocabulary] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const answeredCount = Object.keys(answers).length;
  const correctCount = reading ? reading.questions.filter((question, index) => answers[index] === question.answerIndex).length : 0;
  const finished = Boolean(reading && answeredCount === reading.questions.length);

  async function createReading() {
    setLoading(true);
    setError("");
    setReading(null);
    setAnswers({});
    setShowTranslation(false);
    try {
      const result = await generateAIReading({ data: { level: state.level, topic, explanationLanguage: language } });
      setReading(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function chooseAnswer(questionIndex: number, optionIndex: number) {
    if (answers[questionIndex] !== undefined || !reading) return;
    const next = { ...answers, [questionIndex]: optionIndex };
    setAnswers(next);
    if (Object.keys(next).length === reading.questions.length) {
      const score = reading.questions.filter((question, index) => next[index] === question.answerIndex).length;
      if (score >= 3) complete("reading", `ai-${state.level}-${Date.now()}`, 15);
    }
  }

  return (
    <>
      <PageHeader title="Reading Practice" de="Lesen" desc="Read German texts, build vocabulary and check your understanding." module="/reading" />

      <div className="mb-5 flex flex-wrap gap-2">
        <Btn variant={mode === "ai" ? "primary" : "ghost"} onClick={() => setMode("ai")}><Sparkles className="h-4 w-4" /> AI Reading Coach</Btn>
        <Btn variant={mode === "library" ? "primary" : "ghost"} onClick={() => setMode("library")}><BookOpen className="h-4 w-4" /> Reading Library</Btn>
      </div>

      {mode === "ai" ? (
        <div className="space-y-5">
          <Card>
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-primary/10 p-3 text-primary"><Sparkles className="h-6 w-6" /></div>
              <div className="min-w-0 flex-1">
                <h2 className="text-lg font-bold">Create a reading exercise with AI</h2>
                <p className="mt-1 text-sm text-muted-foreground">Your current level is {state.level}. AI creates an original German passage, five questions, vocabulary and explanations.</p>
              </div>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium">Reading topic
                <select value={topic} onChange={(event) => setTopic(event.target.value)} className="mt-2 w-full rounded-xl border bg-background px-3 py-2.5">
                  {TOPICS.map((item) => <option key={item}>{item}</option>)}
                </select>
              </label>
              <label className="text-sm font-medium">Explanation language
                <select value={language} onChange={(event) => setLanguage(event.target.value as typeof language)} className="mt-2 w-full rounded-xl border bg-background px-3 py-2.5">
                  <option>English</option><option>German</option><option>Telugu</option>
                </select>
              </label>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Btn onClick={createReading} disabled={loading}><Sparkles className="h-4 w-4" /> {loading ? "Creating your passage…" : reading ? "Generate another passage" : "Generate reading exercise"}</Btn>
              <span className="text-xs text-muted-foreground">Level {state.level} · 5 questions · Original AI content</span>
            </div>
            {loading && <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Preparing the passage and checking the questions…</div>}
            {error && <p role="alert" className="mt-4 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
          </Card>

          {reading && <>
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div><p className="text-xs font-semibold uppercase tracking-wider text-primary-glow">{state.level} · Lesen</p><h2 className="mt-1 text-xl font-bold">{reading.title}</h2></div>
                <Btn variant="soft" onClick={() => speak(reading.passage, state.speechRate)}><Volume2 className="h-4 w-4" /> Listen</Btn>
              </div>
              <p className="mt-5 whitespace-pre-line text-base leading-8">{reading.passage}</p>
              <div className="mt-5 border-t pt-4">
                <button className="flex w-full items-center justify-between text-sm font-semibold" onClick={() => setShowTranslation((value) => !value)}><span className="flex items-center gap-2"><Languages className="h-4 w-4" /> Show {language} translation</span>{showTranslation ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}</button>
                {showTranslation && <p className="mt-3 whitespace-pre-line rounded-xl bg-muted/60 p-4 text-sm leading-7">{reading.translation}</p>}
              </div>
            </Card>

            <Card>
              <button className="flex w-full items-center justify-between text-left" onClick={() => setShowVocabulary((value) => !value)}><span className="font-semibold">Important vocabulary ({reading.vocabulary.length})</span>{showVocabulary ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}</button>
              {showVocabulary && <div className="mt-4 divide-y">{reading.vocabulary.map((item, index) => <div key={`${item.word}-${index}`} className="grid gap-1 py-3 sm:grid-cols-[1fr_1fr]"><div><p className="font-semibold">{item.word}</p><p className="text-xs text-muted-foreground">{item.example}</p></div><p className="text-sm text-muted-foreground">{item.meaning}</p></div>)}</div>}
            </Card>

            <Card>
              <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="text-lg font-bold">Check your understanding</h3><p className="text-sm text-muted-foreground">Choose one answer for each question.</p></div><span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold">{answeredCount}/5 answered</span></div>
              <div className="mt-5 space-y-6">
                {reading.questions.map((question, questionIndex) => {
                  const selected = answers[questionIndex];
                  const isCorrect = selected === question.answerIndex;
                  return <div key={`${questionIndex}-${question.question}`}>
                    <p className="font-semibold">{questionIndex + 1}. {question.question}</p>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">{question.options.map((option, optionIndex) => {
                      const isAnswer = optionIndex === question.answerIndex;
                      const selectedWrong = selected === optionIndex && !isCorrect;
                      const style = selected === undefined ? "border-border hover:border-primary/50 hover:bg-muted/50" : isAnswer ? "border-success bg-success/10 text-success" : selectedWrong ? "border-destructive bg-destructive/5 text-destructive" : "border-border opacity-60";
                      return <button key={optionIndex} disabled={selected !== undefined} onClick={() => chooseAnswer(questionIndex, optionIndex)} className={`rounded-xl border px-4 py-3 text-left text-sm transition ${style}`}>{String.fromCharCode(65 + optionIndex)}. {option}</button>;
                    })}</div>
                    {selected !== undefined && <div className={`mt-3 rounded-xl p-3 text-sm ${isCorrect ? "bg-success/10" : "bg-destructive/5"}`}><p className="flex items-center gap-2 font-semibold">{isCorrect ? <CheckCircle2 className="h-4 w-4" /> : <span>✕</span>}{isCorrect ? "Correct!" : `Not quite. Correct answer: ${question.options[question.answerIndex]}`}</p><p className="mt-1 leading-6">{question.explanation}</p></div>}
                  </div>;
                })}
              </div>
              {finished && <div className="mt-6 rounded-xl bg-muted p-4"><p className="text-lg font-bold">Your result: {correctCount}/5 ({Math.round(correctCount / 5 * 100)}%)</p><p className="mt-1 text-sm text-muted-foreground">{correctCount >= 3 ? "Good work! You earned 15 XP. Generate another passage to keep practising." : "Keep practising. Read the explanations and try another passage."}</p><Btn className="mt-3" onClick={createReading} disabled={loading}>Practise another passage</Btn></div>}
            </Card>
            <p className="text-xs text-muted-foreground">AI-generated learning material can occasionally contain errors. Each exercise is checked for structure and duplicate choices; use the feedback option if you notice an incorrect question.</p>
          </>}
        </div>
      ) : (
        <div className="space-y-6">
          {READING[state.level].map((item) => <div key={item.id} className="grid gap-6 lg:grid-cols-2"><Card><div className="flex items-center justify-between gap-2"><h2 className="text-xl font-bold">{item.title}</h2><SpeakButton text={item.text} label="Vorlesen" /></div><p className="mt-4 leading-relaxed">{item.text}</p></Card><Card><h3 className="mb-4 font-semibold">Fragen</h3><QuizBlock quiz={item.quiz} module="reading" itemPrefix={item.id} xp={15} /></Card></div>)}
        </div>
      )}
    </>
  );
}
