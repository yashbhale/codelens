"use client";

import { X } from "lucide-react";
import { SourceCitation } from "@/lib/api";

interface SourceDrawerProps {
  source: SourceCitation | null;
  onClose: () => void;
}

export function SourceDrawer({ source, onClose }: SourceDrawerProps) {
  if (!source) return null;

  return (
    <div className="absolute top-0 right-0 h-[calc(100vh-3.5rem)] w-96 bg-zinc-950 border-l border-white/10 shadow-2xl flex flex-col z-10 animate-in slide-in-from-right duration-200">
      <div className="flex items-center justify-between p-4 border-b border-white/10">
        <h3 className="font-medium text-sm text-zinc-200 truncate pr-4">
          {source.filePath}
        </h3>
        <button 
          onClick={onClose}
          className="p-1 rounded-md hover:bg-white/10 text-zinc-400 hover:text-zinc-100 transition-colors"
        >
          <X size={16} />
        </button>
      </div>
      
      <div className="flex-1 overflow-y-auto bg-zinc-900/50 p-4">
        <div className="mb-4">
          <span className="text-xs font-semibold uppercase tracking-wider text-indigo-400">Lines {source.lineStart} - {source.lineEnd}</span>
        </div>
        <div className="text-sm font-mono text-zinc-300 whitespace-pre-wrap">
          {source.content ? (
            <pre className="p-4 bg-zinc-950 border border-white/5 rounded-lg overflow-x-auto text-xs leading-relaxed text-zinc-300">
              <code>{source.content}</code>
            </pre>
          ) : (
            <span className="text-zinc-500 italic">Source chunk contents could not be loaded.</span>
          )}
        </div>
      </div>
    </div>
  );
}
