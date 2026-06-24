"use client";

import { X, Server, Database, BrainCircuit, Search, ArrowDown } from "lucide-react";

const FlowItem = ({ icon: Icon, title, desc }: any) => (
  <div className="flex flex-col items-center justify-center p-4 bg-zinc-900 border border-white/10 rounded-xl w-64 text-center shadow-lg relative z-10">
    <div className="bg-indigo-500/10 p-2 rounded-full mb-2">
      <Icon className="h-5 w-5 text-indigo-400" />
    </div>
    <h4 className="font-medium text-zinc-100 text-sm mb-1">{title}</h4>
    <p className="text-xs text-zinc-400 leading-relaxed">{desc}</p>
  </div>
);

export function ArchitectureModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-zinc-950 border border-white/10 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl relative">
        <div className="sticky top-0 bg-zinc-950/80 backdrop-blur border-b border-white/10 p-4 flex justify-between items-center z-20">
          <h2 className="text-lg font-semibold text-zinc-100 flex items-center gap-2">
            <Server className="h-5 w-5 text-indigo-400" /> System Architecture
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-lg text-zinc-400 hover:text-white transition">
            <X size={18} />
          </button>
        </div>
        
        <div className="p-8 flex flex-col items-center justify-center relative">
          <FlowItem icon={Server} title="1. Repository Upload" desc="ZIP parsing and file extraction" />
          <ArrowDown className="text-zinc-600 my-2 h-5 w-5" />
          <FlowItem icon={Search} title="2. Code Chunking" desc="Semantic text splitting by syntax" />
          <ArrowDown className="text-zinc-600 my-2 h-5 w-5" />
          <FlowItem icon={BrainCircuit} title="3. Ollama Embeddings" desc="Local model vectorization" />
          <ArrowDown className="text-zinc-600 my-2 h-5 w-5" />
          <FlowItem icon={Database} title="4. pgvector + HNSW" desc="High-performance vector search DB" />
          <ArrowDown className="text-zinc-600 my-2 h-5 w-5" />
          <FlowItem icon={Server} title="5. Redis Cache" desc="Caching responses & query vectors" />
          <ArrowDown className="text-zinc-600 my-2 h-5 w-5" />
          <FlowItem icon={BrainCircuit} title="6. Generative AI" desc="LLM inference using exact source chunks" />
        </div>
      </div>
    </div>
  );
}
