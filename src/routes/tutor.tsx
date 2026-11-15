// import { createFileRoute } from "@tanstack/react-router";
// import { FormEvent, useState } from "react";
// import { Bot, Send, Sparkles, User, Trash2 } from "lucide-react";
// import { Card, PageHeader } from "@/components/learn";
// import { askGermanTutor } from "@/lib/ai-tutor.server";
// import { seo } from "@/lib/seo";

// export const Route = createFileRoute("/tutor")({
//   head: () => seo("AI German Tutor", "Practice German with your personal AI tutor."),
//   component: Page,
// });

// type ChatMessage = { role: "user" | "assistant"; content: string };

// const STARTER_PROMPTS = [
//   "Explain the Akkusativ with simple examples.",
//   "Correct this sentence: Ich habe ein Auto gekauft.",
//   "Ask me five A1 German questions.",
// ];

// function Page() {
//   const [messages, setMessages] = useState<ChatMessage[]>([
//     {
//       role: "assistant",
//       content:
//         "Hallo! Ich bin dein DeutschMeister-Tutor. 😊 Ask me a question, practise a conversation, or send me a German sentence to correct.",
//     },
//   ]);
//   const [input, setInput] = useState("");
//   const [level, setLevel] = useState<"A1" | "A2" | "B1" | "B2" | "C1">("A1");
//   const [language, setLanguage] = useState<"English" | "German" | "Telugu">("English");
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState("");

//   async function sendMessage(event?: FormEvent, suggested?: string) {
//     event?.preventDefault();
//     const text = (suggested ?? input).trim();
//     if (!text || loading) return;

//     const nextMessages: ChatMessage[] = [
//       ...messages,
//       { role: "user", content: text },
//     ];
//     setMessages(nextMessages);
//     setInput("");
//     setError("");
//     setLoading(true);

//     try {
//       const result = await askGermanTutor({
//         data: {
//           level,
//           explanationLanguage: language,
//           messages: nextMessages.slice(-20),
//         },
//       });
//       setMessages([...nextMessages, { role: "assistant", content: result.answer }]);
//     } catch (err) {
//       setError(err instanceof Error ? err.message : "The tutor could not respond. Please try again.");
//     } finally {
//       setLoading(false);
//     }
//   }

//   return (
//     <>
//       <PageHeader
//         title="AI German Tutor"
//         de="Dein Deutsch-Tutor"
//         desc="Practise German, ask grammar questions and get sentence corrections."
//         module="/tutor"
//       />
//       <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_250px]">
//         <Card className="flex min-h-[620px] flex-col p-0">
//           <div className="flex items-center gap-3 border-b p-4">
//             <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary">
//               <Bot className="h-5 w-5" />
//             </div>
//             <div className="min-w-0 flex-1">
//               <p className="font-semibold">DeutschMeister AI</p>
//               <p className="text-xs text-muted-foreground">German learning assistant</p>
//             </div>
//             <button
//               type="button"
//               onClick={() => {
//                 setMessages([{ role: "assistant", content: "Hallo! What would you like to learn today?" }]);
//                 setError("");
//               }}
//               className="rounded-lg p-2 text-muted-foreground hover:bg-muted"
//               aria-label="Clear conversation"
//               title="Clear conversation"
//             >
//               <Trash2 className="h-4 w-4" />
//             </button>
//           </div>

//           <div className="flex-1 space-y-4 overflow-y-auto p-4">
//             {messages.map((message, index) => (
//               <div key={index} className={`flex gap-2 ${message.role === "user" ? "justify-end" : "justify-start"}`}>
//                 {message.role === "assistant" && (
//                   <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
//                     <Bot className="h-4 w-4" />
//                   </div>
//                 )}
//                 <div className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-6 ${
//                   message.role === "user"
//                     ? "bg-primary text-primary-foreground"
//                     : "bg-muted text-foreground"
//                 }`}>
//                   {message.content}
//                 </div>
//                 {message.role === "user" && (
//                   <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-secondary">
//                     <User className="h-4 w-4" />
//                   </div>
//                 )}
//               </div>
//             ))}
//             {loading && (
//               <div className="flex items-center gap-2 text-sm text-muted-foreground">
//                 <Sparkles className="h-4 w-4 animate-pulse" /> Tutor is thinking…
//               </div>
//             )}
//             {error && (
//               <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
//                 {error}
//               </div>
//             )}
//           </div>

//           {messages.length === 1 && (
//             <div className="flex flex-wrap gap-2 px-4 pb-3">
//               {STARTER_PROMPTS.map((prompt) => (
//                 <button
//                   key={prompt}
//                   type="button"
//                   onClick={() => void sendMessage(undefined, prompt)}
//                   className="rounded-full border px-3 py-2 text-left text-xs hover:bg-muted"
//                 >
//                   {prompt}
//                 </button>
//               ))}
//             </div>
//           )}

//           <form onSubmit={(event) => void sendMessage(event)} className="flex gap-2 border-t p-4">
//             <input
//               value={input}
//               onChange={(event) => setInput(event.target.value)}
//               placeholder="Ask something in German, English or Telugu…"
//               maxLength={4000}
//               className="min-w-0 flex-1 rounded-xl border bg-background px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-ring"
//               disabled={loading}
//             />
//             <button
//               type="submit"
//               disabled={loading || !input.trim()}
//               className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
//               aria-label="Send message"
//             >
//               <Send className="h-4 w-4" />
//             </button>
//           </form>
//         </Card>

//         <div className="space-y-4">
//           <Card>
//             <h2 className="font-semibold">Your learning level</h2>
//             <p className="mt-1 text-xs text-muted-foreground">The tutor adapts its explanations to this level.</p>
//             <select
//               value={level}
//               onChange={(event) => setLevel(event.target.value as typeof level)}
//               className="mt-3 w-full rounded-lg border bg-background px-3 py-2 text-sm"
//             >
//               {(["A1", "A2", "B1", "B2", "C1"] as const).map((item) => <option key={item}>{item}</option>)}
//             </select>
//           </Card>
//           <Card>
//             <h2 className="font-semibold">Explanation language</h2>
//             <p className="mt-1 text-xs text-muted-foreground">Choose the language used for grammar explanations.</p>
//             <select
//               value={language}
//               onChange={(event) => setLanguage(event.target.value as typeof language)}
//               className="mt-3 w-full rounded-lg border bg-background px-3 py-2 text-sm"
//             >
//               {(["English", "German", "Telugu"] as const).map((item) => <option key={item}>{item}</option>)}
//             </select>
//           </Card>
//           <Card>
//             <h2 className="font-semibold">You can practise</h2>
//             <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
//               <li>• German grammar and vocabulary</li>
//               <li>• Sentence correction and explanations</li>
//               <li>• A1, A2 and B1 conversations</li>
//               <li>• Goethe and ÖSD-style practice</li>
//             </ul>
//           </Card>
//         </div>
//       </div>
//     </>
//   );
// }
import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Bot, Send, Sparkles, User, Trash2 } from "lucide-react";
import { Card, PageHeader } from "@/components/learn";
import { askGermanTutor } from "@/lib/ai-tutor.server";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/tutor")({
  head: () => seo("AI German Tutor", "Practice German with your personal AI tutor."),
  component: Page,
});

type ChatMessage = { role: "user" | "assistant"; content: string };

const STARTER_PROMPTS = [
  "Explain the Akkusativ with simple examples.",
  "Correct this sentence: Ich habe ein Auto gekauft.",
  "Ask me five A1 German questions.",
];

function Page() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content:
        "Hallo! Ich bin dein DeutschMeister-Tutor. 😊 Ask me a question, practise a conversation, or send me a German sentence to correct.",
    },
  ]);
  const [input, setInput] = useState("");
  const [level, setLevel] = useState<"A1" | "A2" | "B1" | "B2" | "C1">("A1");
  const [language, setLanguage] = useState<"English" | "German" | "Telugu">("English");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function sendMessage(event?: FormEvent, suggested?: string) {
    event?.preventDefault();
    const text = (suggested ?? input).trim();
    if (!text || loading) return;

    const nextMessages: ChatMessage[] = [
      ...messages,
      { role: "user", content: text },
    ];
    setMessages(nextMessages);
    setInput("");
    setError("");
    setLoading(true);

    try {
      const result = await askGermanTutor({
        data: {
          level,
          explanationLanguage: language,
          messages: nextMessages.slice(-20),
        },
      });
      setMessages([...nextMessages, { role: "assistant", content: result.answer }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The tutor could not respond. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PageHeader
        title="AI German Tutor"
        de="Dein Deutsch-Tutor"
        desc="Practise German, ask grammar questions and get sentence corrections."
        module="/tutor"
      />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_250px]">
        <Card className="flex min-h-[620px] flex-col p-0">
          <div className="flex items-center gap-3 border-b p-4">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary">
              <Bot className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">DeutschMeister AI</p>
              <p className="text-xs text-muted-foreground">German learning assistant</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setMessages([{ role: "assistant", content: "Hallo! What would you like to learn today?" }]);
                setError("");
              }}
              className="rounded-lg p-2 text-muted-foreground hover:bg-muted"
              aria-label="Clear conversation"
              title="Clear conversation"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-4">
            {messages.map((message, index) => (
              <div key={index} className={`flex gap-2 ${message.role === "user" ? "justify-end" : "justify-start"}`}>
                {message.role === "assistant" && (
                  <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
                    <Bot className="h-4 w-4" />
                  </div>
                )}
                <div className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-6 ${
                  message.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-foreground"
                }`}>
                  {message.role === "assistant" ? (
                    <div className="space-y-3 break-words [&_h1]:mb-2 [&_h1]:mt-4 [&_h1]:text-lg [&_h1]:font-bold [&_h2]:mb-2 [&_h2]:mt-4 [&_h2]:text-base [&_h2]:font-bold [&_h3]:mb-1 [&_h3]:mt-3 [&_h3]:font-semibold [&_p]:my-2 [&_strong]:font-bold [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:my-1 [&_blockquote]:border-l-2 [&_blockquote]:pl-3 [&_blockquote]:italic [&_code]:rounded [&_code]:bg-background/70 [&_code]:px-1 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-background/70 [&_pre]:p-3 [&_table]:w-full [&_table]:border-collapse [&_th]:border [&_th]:p-2 [&_th]:text-left [&_th]:font-semibold [&_td]:border [&_td]:p-2 [&_hr]:my-3 [&_hr]:border-border">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {message.content}
                      </ReactMarkdown>
                    </div>
                  ) : (
                    <span className="whitespace-pre-wrap">{message.content}</span>
                  )}
                </div>
                {message.role === "user" && (
                  <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-secondary">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Sparkles className="h-4 w-4 animate-pulse" /> Tutor is thinking…
              </div>
            )}
            {error && (
              <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
                {error}
              </div>
            )}
          </div>

          {messages.length === 1 && (
            <div className="flex flex-wrap gap-2 px-4 pb-3">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void sendMessage(undefined, prompt)}
                  className="rounded-full border px-3 py-2 text-left text-xs hover:bg-muted"
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={(event) => void sendMessage(event)} className="flex gap-2 border-t p-4">
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask something in German, English or Telugu…"
              maxLength={4000}
              className="min-w-0 flex-1 rounded-xl border bg-background px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-ring"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
              aria-label="Send message"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </Card>

        <div className="space-y-4">
          <Card>
            <h2 className="font-semibold">Your learning level</h2>
            <p className="mt-1 text-xs text-muted-foreground">The tutor adapts its explanations to this level.</p>
            <select
              value={level}
              onChange={(event) => setLevel(event.target.value as typeof level)}
              className="mt-3 w-full rounded-lg border bg-background px-3 py-2 text-sm"
            >
              {(["A1", "A2", "B1", "B2", "C1"] as const).map((item) => <option key={item}>{item}</option>)}
            </select>
          </Card>
          <Card>
            <h2 className="font-semibold">Explanation language</h2>
            <p className="mt-1 text-xs text-muted-foreground">Choose the language used for grammar explanations.</p>
            <select
              value={language}
              onChange={(event) => setLanguage(event.target.value as typeof language)}
              className="mt-3 w-full rounded-lg border bg-background px-3 py-2 text-sm"
            >
              {(["English", "German", "Telugu"] as const).map((item) => <option key={item}>{item}</option>)}
            </select>
          </Card>
          <Card>
            <h2 className="font-semibold">You can practise</h2>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li>• German grammar and vocabulary</li>
              <li>• Sentence correction and explanations</li>
              <li>• A1, A2 and B1 conversations</li>
              <li>• Goethe and ÖSD-style practice</li>
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
        