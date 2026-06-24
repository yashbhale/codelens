"use client";

import { useRepositoryStats, useEmbeddingStats, useCacheStats } from "@/hooks/api-hooks";
import { Skeleton } from "@/components/ui/skeleton";
import { FolderGit2, FileCode2, Database, AlertCircle, Activity, CheckCircle2 } from "lucide-react";

function HealthItem({ label, status }: { label: string; status: boolean }) {
  return (
    <div className="flex justify-between items-center text-sm">
      <span className={status ? "text-zinc-300" : "text-zinc-500"}>{label}</span>
      {status ? (
        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
      ) : (
        <div className="h-4 w-4 rounded-full border-2 border-zinc-700 border-t-zinc-500 animate-spin" />
      )}
    </div>
  );
}

export function RepoSidebar({ repoId }: { repoId: string }) {
  const { data: stats, isLoading: isLoadingStats } = useRepositoryStats(repoId);
  const { data: embedStats, isLoading: isLoadingEmbed } = useEmbeddingStats(repoId);
  const { data: cacheStats, isError: isErrorCache } = useCacheStats();

  const isFilesIndexed = (stats?.totalFiles ?? 0) > 0;
  const isChunksGenerated = (embedStats?.totalChunks ?? 0) > 0;
  const isEmbeddingsReady = isChunksGenerated && (embedStats?.remainingChunks === 0);
  const isRedisConnected = !!cacheStats && !isErrorCache;
  const isAiReady = isFilesIndexed && isChunksGenerated && isEmbeddingsReady && isRedisConnected;

  return (
    <div className="w-72 border-r border-white/10 bg-zinc-950/50 flex flex-col h-[calc(100vh-3.5rem)] overflow-y-auto">
      <div className="p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-indigo-500/10 rounded-lg">
            <FolderGit2 className="h-5 w-5 text-indigo-400" />
          </div>
          <h2 className="font-semibold text-zinc-100 truncate" title="Repository Info">Repository Info</h2>
        </div>

        <div className="space-y-8">
          {/* Repository Health */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 flex items-center gap-2">
              <Activity className="h-3.5 w-3.5" /> Repository Health
            </h3>
            <div className="bg-white/5 rounded-lg p-4 space-y-3 border border-white/5">
              <HealthItem label="Files Indexed" status={isFilesIndexed} />
              <HealthItem label="Chunks Generated" status={isChunksGenerated} />
              <HealthItem label="Embeddings Ready" status={isEmbeddingsReady} />
              <HealthItem label="Redis Connected" status={isRedisConnected} />
              <div className="pt-3 border-t border-white/10 mt-1">
                <HealthItem label="AI Ready" status={isAiReady} />
              </div>
            </div>
          </div>

          {/* File Stats */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 flex items-center gap-2">
              <FileCode2 className="h-3.5 w-3.5" /> File Statistics
            </h3>
            {isLoadingStats ? (
              <Skeleton className="h-20 w-full bg-white/5" />
            ) : (
              <div className="bg-white/5 rounded-lg p-4 space-y-3 border border-white/5">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-zinc-400">Total Files</span>
                  <span className="font-medium text-zinc-200">{stats?.totalFiles || 0}</span>
                </div>
                {stats && Object.entries(stats).filter(([k]) => k !== 'totalFiles').map(([lang, count]) => (
                  <div key={lang} className="flex justify-between items-center text-sm">
                    <span className="text-zinc-500 capitalize">{lang}</span>
                    <span className="text-zinc-300">{count}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Embedding Stats */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 flex items-center gap-2">
              <Database className="h-3.5 w-3.5" /> Vector Index
            </h3>
            {isLoadingEmbed ? (
              <Skeleton className="h-24 w-full bg-white/5" />
            ) : (
              <div className="bg-white/5 rounded-lg p-4 space-y-3 border border-white/5">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-zinc-400">Total Chunks</span>
                  <span className="font-medium text-zinc-200">{embedStats?.totalChunks || 0}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-zinc-400">Embedded</span>
                  <span className="text-emerald-400 font-medium">{embedStats?.embeddedChunks || 0}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-zinc-400">Remaining</span>
                  <span className="text-zinc-300">{embedStats?.remainingChunks || 0}</span>
                </div>
                {!!embedStats?.failedChunks && embedStats.failedChunks > 0 && (
                  <div className="flex justify-between items-center text-sm pt-2 border-t border-white/10 text-red-400">
                    <span className="flex items-center gap-1"><AlertCircle className="h-3 w-3"/> Failed</span>
                    <span>{embedStats.failedChunks}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
