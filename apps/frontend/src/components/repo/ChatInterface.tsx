"use client";

import { useState, useRef, useEffect } from "react";
import { Send } from "lucide-react";
import { useAskCodeLens } from "@/hooks/api-hooks";
import { ChatMessage } from "./ChatMessage";
import { SourceDrawer } from "./SourceDrawer";
import { SourceCitation } from "@/lib/api";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: SourceCitation[];
  debugInfo?: any;
}

const EXAMPLE_QUESTIONS = [
  "How is authentication implemented?",
  "Explain the complete application flow",
  "How is Cloudinary configured?",
  "Which APIs are used?"
];

export function ChatInterface({ repoId }: { repoId: string }) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "Hello! I'm CodeLens AI. I've analyzed this repository and I'm ready to answer any questions about the codebase. What would you like to know?",
    }
  ]);
  const [input, setInput] = useState("");
  const [activeSource, setActiveSource] = useState<SourceCitation | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const { mutate: askQuestion, isPending } = useAskCodeLens();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isPending]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isPending) return;

    const userMsg: Message = { id: Date.now().toString(), role: "user", content: input };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");

    askQuestion(
      { repositoryId: repoId, question: userMsg.content },
      {
        onSuccess: (data) => {
          // The backend currently appends sources to the end of the `answer` string directly, 
          // but we also have the `sources` array to render UI buttons.
          // Let's strip the appended "Sources:\n* ..." text from the end of the answer if it exists,
          // so we can render it richly via the ChatMessage component.
          let cleanAnswer = data.answer;
          const sourcesIndex = cleanAnswer.indexOf("\n\nSources:\n");
          if (sourcesIndex !== -1) {
            cleanAnswer = cleanAnswer.substring(0, sourcesIndex);
          }

          setMessages((prev) => [
            ...prev,
            {
              id: Date.now().toString(),
              role: "assistant",
              content: cleanAnswer,
              sources: data.sources?.map((s) => {
                const chunk = data.retrievedChunks?.find(
                  (c) => c.filePath === s.filePath && c.lineStart === s.lineStart && c.lineEnd === s.lineEnd
                );
                return { ...s, content: chunk?.content };
              }),
              debugInfo: {
                retrievedChunksCount: data.retrievedChunksCount,
                totalContextCharacters: data.totalContextCharacters,
                totalContextTokensEstimate: data.totalContextTokensEstimate,
                similarityScores: data.similarityScores,
                provider: data.provider,
                modelName: data.modelName,
                retrievalTimeMs: data.retrievalTimeMs,
                generationTimeMs: data.generationTimeMs,
                cacheHit: data.cacheHit,
                cacheType: data.cacheType,
              }
            },
          ]);
        },
        onError: (err: any) => {
          setMessages((prev) => [
            ...prev,
            {
              id: Date.now().toString(),
              role: "assistant",
              content: `**Error:** ${err.response?.data?.error || err.message || "Failed to generate answer."}`,
            },
          ]);
        },
      }
    );
  };

  return (
    <div className="flex-1 flex flex-col relative overflow-hidden bg-zinc-950">
      {/* Chat Messages Area */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto py-6 flex flex-col gap-2">
          {messages.map((msg) => (
            <ChatMessage
              key={msg.id}
              role={msg.role}
              content={msg.content}
              sources={msg.sources}
              debugInfo={msg.debugInfo}
              onSourceClick={setActiveSource}
            />
          ))}
          {isPending && (
            <ChatMessage role="assistant" content="" isLoading={true} />
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      {messages.length === 1 && (
        <div className="flex flex-wrap justify-center gap-2 max-w-2xl mx-auto mb-4 px-4">
          {EXAMPLE_QUESTIONS.map((q, idx) => (
            <button
              key={idx}
              onClick={() => setInput(q)}
              className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-full text-xs text-zinc-300 transition-colors"
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {/* Input Form */}
      <div className="p-4 border-t border-white/10 bg-zinc-950/50 backdrop-blur-md">
        <div className="max-w-3xl mx-auto">
          <form
            onSubmit={handleSubmit}
            className="relative flex items-end overflow-hidden rounded-xl bg-zinc-900 border border-white/10 focus-within:border-indigo-500/50 focus-within:ring-1 focus-within:ring-indigo-500/50 transition-all"
          >
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about this codebase..."
              className="w-full max-h-60 min-h-[56px] resize-none bg-transparent px-4 py-4 pr-12 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
              rows={1}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit(e);
                }
              }}
            />
            <button
              type="submit"
              disabled={!input.trim() || isPending}
              className="absolute right-2 bottom-2 p-2 rounded-lg bg-indigo-500 text-white disabled:opacity-50 disabled:bg-zinc-800 disabled:text-zinc-500 transition-colors"
            >
              <Send size={16} className={input.trim() && !isPending ? "translate-x-0.5 -translate-y-0.5 transition-transform" : ""} />
            </button>
          </form>
          <div className="text-center mt-2">
            <span className="text-[10px] text-zinc-600">AI answers may be inaccurate. Double check important information.</span>
          </div>
        </div>
      </div>

      {/* Slide-out Source Viewer */}
      <SourceDrawer source={activeSource} onClose={() => setActiveSource(null)} />
    </div>
  );
}
