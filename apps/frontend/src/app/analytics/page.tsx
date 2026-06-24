"use client";

import { useRepositories, useCacheStats } from "@/hooks/api-hooks";
import { FolderGit2, Database, Zap, HardDrive, BarChart3, Activity } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import React from "react";

const MetricCard = ({ title, value, icon: Icon, isLoading }: any) => (
  <div className="bg-zinc-950/50 border border-white/10 rounded-xl p-6 flex flex-col relative overflow-hidden group">
    <div className="absolute top-0 right-0 p-6 opacity-20 group-hover:opacity-30 transition-opacity">
      <Icon className="h-16 w-16 text-indigo-400" />
    </div>
    <div className="relative z-10">
      <h3 className="text-zinc-400 text-sm font-medium mb-2 uppercase tracking-wider">{title}</h3>
      {isLoading ? (
        <Skeleton className="h-10 w-24 bg-white/10" />
      ) : (
        <div className="text-3xl font-semibold text-zinc-100">{value}</div>
      )}
    </div>
  </div>
);

export default function AnalyticsPage() {
  const { data: repos, isLoading: isLoadingRepos } = useRepositories();
  const { data: cache, isLoading: isLoadingCache } = useCacheStats();

  const totalRepos = repos?.length || 0;
  const totalFiles = repos?.reduce((acc, r) => acc + (r.file_count || 0), 0) || 0;

  let keyspaceHits = 0;
  let keyspaceMisses = 0;
  if (cache?.info) {
    const hitsLine = cache.info.find((line: string) => line.startsWith('keyspace_hits:'));
    const missesLine = cache.info.find((line: string) => line.startsWith('keyspace_misses:'));
    if (hitsLine) keyspaceHits = parseInt(hitsLine.split(':')[1], 10);
    if (missesLine) keyspaceMisses = parseInt(missesLine.split(':')[1], 10);
  }

  const totalQueries = keyspaceHits + keyspaceMisses;
  const hitRate = totalQueries > 0 ? ((keyspaceHits / totalQueries) * 100).toFixed(1) + "%" : "0%";

  return (
    <div className="container mx-auto px-4 py-12 max-w-6xl animate-in fade-in duration-500">
      <div className="mb-10">
        <h1 className="text-3xl font-bold tracking-tight text-white mb-2 flex items-center gap-3">
          <BarChart3 className="text-indigo-400" /> Global Analytics
        </h1>
        <p className="text-zinc-400 text-lg">
          Platform-wide metrics for repository processing and AI generation performance.
        </p>
      </div>

      <div className="space-y-12">
        {/* Repository Stats */}
        <section>
          <h2 className="text-xl font-semibold text-zinc-100 mb-6 flex items-center gap-2">
            <FolderGit2 className="h-5 w-5 text-indigo-400" /> Repository Metrics
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <MetricCard title="Total Repositories" value={totalRepos} icon={FolderGit2} isLoading={isLoadingRepos} />
            <MetricCard title="Total Files Indexed" value={totalFiles} icon={HardDrive} isLoading={isLoadingRepos} />
          </div>
        </section>

        {/* Cache Stats */}
        <section>
          <h2 className="text-xl font-semibold text-zinc-100 mb-6 flex items-center gap-2">
            <Zap className="h-5 w-5 text-amber-400" /> Redis Cache Performance
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard title="Cache Hits" value={keyspaceHits.toLocaleString()} icon={Zap} isLoading={isLoadingCache} />
            <MetricCard title="Cache Misses" value={keyspaceMisses.toLocaleString()} icon={Activity} isLoading={isLoadingCache} />
            <MetricCard title="Hit Rate" value={hitRate} icon={BarChart3} isLoading={isLoadingCache} />
            <MetricCard title="Active Keys" value={cache?.keys || 0} icon={Database} isLoading={isLoadingCache} />
          </div>
        </section>
      </div>
    </div>
  );
}
