"use client";

import { useRepositories } from "@/hooks/api-hooks";
import { RepositoryCard } from "./RepositoryCard";
import { Skeleton } from "@/components/ui/skeleton";

export function RepositoryList() {
  const { data: repositories, isLoading, error } = useRepositories();

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-[180px] w-full rounded-xl bg-white/5" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400">
        Failed to load repositories. Please ensure the backend is running.
      </div>
    );
  }

  if (!repositories || repositories.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center border border-white/10 rounded-xl bg-white/5">
        <h3 className="text-lg font-medium text-zinc-300">No repositories yet</h3>
        <p className="mt-2 text-sm text-zinc-500">
          Upload a codebase above to start chatting with your code.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {repositories.map((repo) => (
        <RepositoryCard key={repo.id} repository={repo} />
      ))}
    </div>
  );
}
