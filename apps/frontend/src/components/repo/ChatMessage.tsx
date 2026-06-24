"use client";

import { User, Bot, FileCode2, Zap, BrainCircuit } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { SourceCitation } from "@/lib/api";
import { Badge } from "@/components/ui/badge";

interface ChatMessageProps {
  role: "user" | "assistant";
  content: string;
  sources?: SourceCitation[];
  onSourceClick?: (source: SourceCitation) => void;
  isLoading?: boolean;
  debugInfo?: any;
}

export function ChatMessage({ role, content, sources, onSourceClick, isLoading, debugInfo }: ChatMessageProps) {
  const isUser = role === "user";

  return (
    <div className={`flex w-full gap-4 px-4 py-6 ${isUser ? "" : "bg-white/[0.02] border-y border-white/[0.05]"}`}>
      <div className={`flex h-8 w-8 shrink-0 select-none items-center justify-center rounded-md border shadow-sm ${
        isUser 
          ? "bg-zinc-800 border-zinc-700 text-zinc-100" 
          : "bg-indigo-500/10 border-indigo-500/20 text-indigo-400"
      }`}>
        {isUser ? <User size={16} /> : <Bot size={16} />}
      </div>
      
      <div className="flex flex-1 flex-col gap-2 min-w-0">
        {!isUser && debugInfo !== undefined && !isLoading && (
          <div className="flex items-center mb-1">
            {debugInfo?.cacheHit ? (
              <Badge variant="secondary" className="bg-amber-500/10 text-amber-500 border border-amber-500/20 hover:bg-amber-500/20 px-2 py-0.5 text-[10px] font-medium tracking-wide">
                <Zap className="mr-1.5 h-3 w-3" />
                Served from Redis Cache
              </Badge>
            ) : (
              <Badge variant="outline" className="text-zinc-400 border-zinc-700 bg-zinc-900/50 px-2 py-0.5 text-[10px] font-medium tracking-wide">
                <BrainCircuit className="mr-1.5 h-3 w-3" />
                Fresh AI Response
              </Badge>
            )}
          </div>
        )}
        <div className="text-zinc-300 prose prose-invert max-w-none prose-p:leading-relaxed prose-pre:bg-zinc-900 prose-pre:border prose-pre:border-white/10 text-sm">
          {isLoading ? (
            <div className="flex gap-1 items-center h-5">
              <div className="w-2 h-2 rounded-full bg-zinc-500 animate-pulse" />
              <div className="w-2 h-2 rounded-full bg-zinc-500 animate-pulse delay-75" />
              <div className="w-2 h-2 rounded-full bg-zinc-500 animate-pulse delay-150" />
            </div>
          ) : (
            <ReactMarkdown>{content}</ReactMarkdown>
          )}
        </div>
        
        {sources && sources.length > 0 && (
          <div className="mt-4 flex flex-col gap-2">
            <span className="text-xs font-medium text-zinc-500 uppercase tracking-wider">Sources used</span>
            <div className="flex flex-wrap gap-2">
              {sources.map((source, idx) => (
                <button
                  key={idx}
                  onClick={() => onSourceClick?.(source)}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded text-xs text-zinc-300 transition-colors truncate max-w-xs"
                  title={source.filePath}
                >
                  <FileCode2 size={12} className="text-indigo-400 shrink-0" />
                  <span className="truncate">{source.filePath.split('/').pop()}</span>
                  <span className="text-zinc-500 shrink-0">L{source.lineStart}-{source.lineEnd}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {debugInfo && (
          <div className="mt-2 p-3 bg-zinc-900/50 border border-white/5 rounded-lg text-xs font-mono text-zinc-400 flex flex-col gap-1">
            <span className="font-semibold text-zinc-300 mb-1 border-b border-white/5 pb-1">Debug Info</span>
            <span>Retrieved Chunks: {debugInfo.retrievedChunksCount}</span>
            <span>Context Length: {debugInfo.totalContextCharacters} chars (~{debugInfo.totalContextTokensEstimate} tokens)</span>
            <span>Similarities: {debugInfo.similarityScores?.map((s: number) => s.toFixed(3)).join(', ')}</span>
            <span>Provider: {debugInfo.provider} ({debugInfo.modelName})</span>
            <span>Timing: {debugInfo.retrievalTimeMs}ms ret / {debugInfo.generationTimeMs}ms gen</span>
          </div>
        )}
      </div>
    </div>
  );
}
