"use client";

import { useState } from "react";
import { GitBranch, Loader2 } from "lucide-react";
import { useImportRepository } from "@/hooks/api-hooks";
import { Card } from "@/components/ui/card";

export function ImportCard() {
  const [url, setUrl] = useState("");
  const { mutate: importRepo, isPending } = useImportRepository();

  const handleImport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.startsWith("https://github.com/")) {
      alert("Please enter a valid public GitHub URL.");
      return;
    }
    importRepo(url);
    setUrl("");
  };

  return (
    <Card className="flex flex-col p-8 border border-white/10 transition-all duration-200 bg-white/5 backdrop-blur-sm hover:border-white/20 relative">
      <div className="flex flex-col gap-4 mb-4">
        <div className="flex items-center gap-3">
          <div className="rounded-full bg-indigo-500/10 p-3 text-indigo-400">
            {isPending ? <Loader2 className="h-6 w-6 animate-spin text-indigo-400" /> : <GitBranch className="h-6 w-6 text-indigo-400" />}
          </div>
          <div>
            <h3 className="text-lg font-medium text-zinc-200">Import GitHub Repository</h3>
            <p className="text-sm text-zinc-500">Paste a public GitHub URL to start chatting.</p>
          </div>
        </div>
      </div>
      
      <form onSubmit={handleImport} className="flex flex-col sm:flex-row gap-2 mt-auto relative z-10">
        <input
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://github.com/shadcn-ui/ui"
          className="flex-1 rounded-md border border-white/10 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-1 focus:ring-indigo-500/50 disabled:opacity-50"
          disabled={isPending}
          required
        />
        <button
          type="submit"
          disabled={isPending || !url}
          className="rounded-md bg-indigo-500 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
        >
          {isPending ? "Importing..." : "Import"}
        </button>
      </form>
    </Card>
  );
}
