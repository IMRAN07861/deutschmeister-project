import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Bot, MessageCircle, Mic, MicOff, RotateCcw, Send, User, Volume2, VolumeX } from "lucide-react";
import { Btn, Card, PageHeader } from "@/components/learn";
import { useProgress } from "@/lib/store";
import { seo } from "@/lib/seo";
import { speak, getRecognizer } from "@/lib/speech";
import { practiseGermanSpeaking } from "@/lib/ai-tutor.server";

export const Route = createFileRoute("/speaking")({
  head: () => seo("AI Speaking Practice", "Practise German conversations with your AI partner using your voice."),
  component: Page,
});

type Message = { role: "user" | "assistant"; content: string };

const TOPICS: Record<"A1" | "A2" | "B1", string[]> = {
  A1: ["Introducing yourself", "Family and hobbies", "Food and shopping", "Daily routine"],
  A2: ["Last weekend", "Planning a trip", "At the doctor", "Work and daily life"],
  B1: ["Working in Germany", "Learning languages", "Environment and transport", "Giving your opinion"],
};

const GREETINGS: Record<"A1" | "A2" | "B1", string> = {
  A1: "Hallo! Schön, dass du da bist. Wie heißt du und woher kommst du?",
  A2: "Hallo! Lass uns Deutsch sprechen. Was hast du am letzten Wochenende gemacht?",
  B1: "Willkommen zum Deutschgespräch! Welches Thema interessiert dich heute besonders und warum?",
};

function plainText(value: string) {
  return value
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_~|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function Page() {
  const { state, complete } = useProgress();
  const level = state.level as "A1" | "A2" | "B1";
  const [topic, setTopic] = useState(TOPICS[level][0]);
  const [language, setLanguage] = useState<"English" | "German" | "Telugu">("English");
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", content: GREETINGS[level] },
  ]);
  const [draft, setDraft] = useState("");
  const [transcriptOptions, setTranscriptOptions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [listening, setListening] = useState(false);
  const [voiceReplies, setVoiceReplies] = useState(true);
  const recognizerRef = useRef<ReturnType<typeof getRecognizer>>(null);

  useEffect(() => () => {
    recognizerRef.current?.stop();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  function startNewConversation(nextTopic = topic) {
    recognizerRef.current?.stop();
    setListening(false);
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    setTopic(nextTopic);
    setMessages([{ role: "assistant", content: GREETINGS[level] }]);
    setDraft("");
    setTranscriptOptions([]);
    setError("");
  }

  function startListening() {
    setError("");
    if (listening) {
      recognizerRef.current?.stop();
      setListening(false);
      return;
    }

    const recognizer = getRecognizer();
    if (!recognizer) {
      setError("Voice input is not supported by this browser. Please use the text box or try a supported browser such as Chrome.");
      return;
    }

    recognizer.lang = "de-DE";
    // Ask the browser for alternative interpretations when it supports them.
    // This cannot change the recognition engine, but lets the learner choose
    // the closest transcript instead of being stuck with its first guess.
    (recognizer as any).maxAlternatives = 3;
    recognizer.onresult = (event: any) => {
      const result = event.results?.[0];
      const options = result
        ? Array.from({ length: result.length }, (_, index) => String(result[index]?.transcript ?? "").trim())
            .filter((value, index, all) => value.length > 0 && all.indexOf(value) === index)
        : [];
      if (options.length > 0) {
        setTranscriptOptions(options);
        setDraft(options[0]);
      }
    };
    recognizer.onerror = (event: any) => {
      setListening(false);
      const reason = event.error === "not-allowed"
        ? "Microphone permission was blocked. Allow microphone access in your browser settings."
        : "I could not hear that clearly. Please try again or type your answer.";
      setError(reason);
    };
    recognizer.onend = () => setListening(false);
    recognizerRef.current = recognizer;

    try {
      recognizer.start();
      setListening(true);
    } catch {
      setListening(false);
      setError("The microphone could not start. Please try again.");
    }
  }

  function playReply(text: string) {
    const played = speak(plainText(text), 0.9);
    if (!played) setError("Audio playback is not supported in this browser.");
  }

  async function sendMessage(event?: FormEvent) {
    event?.preventDefault();
    const text = draft.trim();
    if (!text || loading) return;

    recognizerRef.current?.stop();
    setListening(false);
    const nextMessages: Message[] = [...messages, { role: "user", content: text }];
    setMessages(nextMessages);
    setDraft("");
    setTranscriptOptions([]);
    setLoading(true);
    setError("");

    try {
      const result = await practiseGermanSpeaking({
        data: {
          level,
          explanationLanguage: language,
          topic,
          messages: nextMessages.slice(-12),
        },
      });
      setMessages([...nextMessages, { role: "assistant", content: result.answer }]);
      complete("speaking", `conversation-${level}-${topic}`, 10);
      if (voiceReplies) playReply(result.answer);
    } catch (err) {
      setMessages(messages);
      setDraft(text);
      setError(err instanceof Error ? err.message : "The speaking partner could not respond. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PageHeader
        title="AI Speaking Partner"
        de="Sprechen"
        desc="Speak German, listen to your AI partner, and practise natural conversations."
        module="/speaking"
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
        <Card className="flex min-h-[620px] flex-col p-0">
          <div className="flex flex-wrap items-center gap-3 border-b p-4">
            <div className="rounded-full bg-primary/10 p-2 text-primary"><Bot className="h-5 w-5" /></div>
            <div className="min-w-0 flex-1">
              <h2 className="font-semibold">DeutschMeister Conversation</h2>
              <p className="text-xs text-muted-foreground">Voice + text practice · {level} · {topic}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setVoiceReplies((value) => {
                  if (value && typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
                  return !value;
                });
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-secondary px-3 py-2 text-sm font-medium hover:bg-accent"
              aria-pressed={voiceReplies}
              title="Turn AI voice replies on or off"
            >
              {voiceReplies ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              AI voice {voiceReplies ? "On" : "Off"}
            </button>
            <Btn variant="soft" onClick={() => startNewConversation()}><RotateCcw className="h-4 w-4" />New</Btn>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-4">
            {messages.map((message, index) => (
              <div key={`${index}-${message.role}`} className={`flex gap-2 ${message.role === "user" ? "justify-end" : "justify-start"}`}>
                {message.role === "assistant" && <div className="mt-1 h-8 w-8 shrink-0 rounded-full bg-primary/10 p-2 text-primary"><Bot className="h-4 w-4" /></div>}
                <div className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${message.role === "user" ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"}`}>
                  {message.role === "assistant" ? (
                    <div className="prose prose-sm max-w-none break-words dark:prose-invert [&_p]:my-1 [&_strong]:font-bold [&_ul]:my-1 [&_ul]:list-disc [&_ul]:pl-5">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown>
                    </div>
                  ) : message.content}
                  {message.role === "assistant" && (
                    <button type="button" onClick={() => playReply(message.content)} className="mt-2 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-primary hover:bg-background/70" title="Listen to this German message">
                      <Volume2 className="h-3.5 w-3.5" /> Listen
                    </button>
                  )}
                </div>
                {message.role === "user" && <div className="mt-1 h-8 w-8 shrink-0 rounded-full bg-muted p-2"><User className="h-4 w-4" /></div>}
              </div>
            ))}
            {loading && <p className="ml-10 text-sm text-muted-foreground">Dein Tutor denkt nach…</p>}
          </div>

          {listening && <p className="mx-4 mb-2 flex items-center gap-2 text-sm font-medium text-primary"><span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />Listening… Speak in German, then tap the microphone again.</p>}
          {error && <p role="alert" className="mx-4 mb-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}

          {transcriptOptions.length > 1 && (
            <div className="border-t bg-muted/30 px-3 py-3">
              <p className="mb-2 text-xs font-medium text-muted-foreground">Did the microphone hear you correctly? Choose the closest version:</p>
              <div className="flex flex-wrap gap-2">
                {transcriptOptions.map((option, index) => (
                  <button
                    key={`${index}-${option}`}
                    type="button"
                    onClick={() => setDraft(option)}
                    className={`rounded-xl border px-3 py-2 text-left text-sm transition ${draft === option ? "border-primary bg-primary/10 text-foreground" : "bg-background hover:bg-accent"}`}
                  >
                    <span className="mr-1 text-xs text-muted-foreground">{index + 1}.</span>{option}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">You can also edit the selected sentence in the text box.</p>
            </div>
          )}

          <form onSubmit={sendMessage} className="flex flex-wrap gap-2 border-t p-3">
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Speak or type your answer in German…"
              maxLength={2000}
              className="min-w-0 flex-1 rounded-xl border bg-background px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary"
              disabled={loading}
            />
            <button
              type="button"
              onClick={startListening}
              disabled={loading}
              className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition ${listening ? "bg-red-600 text-white hover:bg-red-700" : "bg-secondary text-secondary-foreground hover:bg-accent"}`}
              aria-label={listening ? "Stop microphone" : "Start microphone"}
              title={listening ? "Stop listening" : "Speak in German"}
            >
              {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              {listening ? "Stop" : "Speak"}
            </button>
            <Btn type="submit" disabled={loading || !draft.trim()}><Send className="h-4 w-4" />Send</Btn>
          </form>
        </Card>

        <div className="space-y-4">
          <Card>
            <h3 className="font-semibold">Conversation topic</h3>
            <div className="mt-3 space-y-2">
              {TOPICS[level].map((item) => (
                <button
                  key={item}
                  onClick={() => startNewConversation(item)}
                  className={`w-full rounded-xl px-3 py-2 text-left text-sm transition ${topic === item ? "bg-primary text-primary-foreground" : "bg-secondary hover:bg-accent"}`}
                >
                  {item}
                </button>
              ))}
            </div>
          </Card>

          <Card>
            <h3 className="font-semibold">Explanation language</h3>
            <p className="mt-1 text-xs text-muted-foreground">Corrections are explained in your selected language.</p>
            <select
              value={language}
              onChange={(event) => setLanguage(event.target.value as typeof language)}
              className="mt-3 w-full rounded-lg border bg-background px-3 py-2 text-sm"
            >
              <option value="English">English</option>
              <option value="German">German</option>
              <option value="Telugu">Telugu</option>
            </select>
          </Card>

          <Card>
            <div className="flex items-center gap-2 font-semibold"><MessageCircle className="h-4 w-4 text-primary" />How to practise</div>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-muted-foreground">
              <li>Tap Speak and answer in German.</li>
              <li>Tap Stop when you finish speaking.</li>
              <li>Check the recognized words, then tap Send.</li>
              <li>Listen to the AI reply and repeat it aloud.</li>
            </ul>
            <p className="mt-3 text-xs text-muted-foreground">Microphone recognition depends on browser support and microphone permission. Voice input is not a pronunciation score.</p>
          </Card>
        </div>
      </div>
    </>
  );
}
