"use client";

import Link from "next/link";
import { Code2, LayoutTemplate, LineChart } from "lucide-react";
import { useState } from "react";
import { ArchitectureModal } from "./ArchitectureModal";

export function Navbar() {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-white/10 bg-zinc-950/80 backdrop-blur-md">
      <div className="flex h-14 items-center justify-between px-4 md:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2 transition-opacity hover:opacity-80">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-400">
              <Code2 size={18} />
            </div>
            <span className="font-semibold tracking-tight text-zinc-100">CodeLens AI</span>
          </Link>
          <div className="h-4 w-px bg-white/10 hidden md:block"></div>
          <Link href="/analytics" className="hidden md:flex items-center gap-1.5 text-sm font-medium text-zinc-400 hover:text-zinc-100 transition-colors">
            <LineChart size={15} />
            Analytics
          </Link>
        </div>
        
        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-zinc-300 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg transition-colors"
        >
          <LayoutTemplate size={15} />
          <span className="hidden sm:inline">View Architecture</span>
        </button>
      </div>
      <ArchitectureModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </nav>
  );
}
