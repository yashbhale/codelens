"use client";

import Link from "next/link";
import { format } from "date-fns";
import { FolderGit2, CheckCircle2, Loader2, AlertCircle, HardDrive, Files, ArrowRight } from "lucide-react";
import { Card, CardHeader, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useEmbeddingStats } from "@/hooks/api-hooks";
import { api, Repository } from "@/lib/api";

interface Props {
  repository: Repository;
}

export function RepositoryCard({ repository }: Props) {
  const { data: embedStats } = useEmbeddingStats(repository.status === 'completed' ? repository.id : '');

  const getStatusBadge = () => {
    switch (repository.status) {
      case "completed":
        return <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20"><CheckCircle2 className="mr-1 h-3 w-3" /> Ready</Badge>;
      case "failed":
        return <Badge variant="destructive" className="bg-red-500/10 text-red-400 border-red-500/20"><AlertCircle className="mr-1 h-3 w-3" /> Failed</Badge>;
      default:
        return <Badge variant="secondary" className="bg-amber-500/10 text-amber-400 border-amber-500/20"><Loader2 className="mr-1 h-3 w-3 animate-spin" /> Processing</Badge>;
    }
  };

  return (
    <Card className="flex flex-col bg-white/5 border-white/10 overflow-hidden transition-all hover:bg-white/[0.07]">
      <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
        <div className="flex items-center gap-3">
          <div className="rounded-md bg-white/10 p-2">
            <FolderGit2 className="h-5 w-5 text-indigo-400" />
          </div>
          <div className="flex flex-col">
            <h3 className="font-semibold text-zinc-100 truncate max-w-[180px] sm:max-w-[200px]" title={repository.name}>
              {repository.name}
            </h3>
            <span className="text-xs text-zinc-500">
              {format(new Date(repository.created_at), "MMM d, yyyy")}
            </span>
          </div>
        </div>
        {getStatusBadge()}
      </CardHeader>
      
      <CardContent className="flex-1 py-4">
        <div className="grid grid-cols-2 gap-4 text-sm text-zinc-400">
          <div className="flex items-center gap-2">
            <Files className="h-4 w-4" />
            <span>{repository.file_count} Files</span>
          </div>
          {embedStats && (
            <div className="flex items-center gap-2">
              <HardDrive className="h-4 w-4" />
              <span>{embedStats.embeddedChunks} Chunks</span>
            </div>
          )}
        </div>
        {repository.error_message && (
          <p className="mt-3 text-xs text-red-400 bg-red-500/10 p-2 rounded border border-red-500/20">
            {repository.error_message}
          </p>
        )}
      </CardContent>
      
      <CardFooter className="pt-2 pb-4">
        {repository.status === "completed" ? (
          <Link href={`/repo/${repository.id}`} className="w-full">
            <button className="flex w-full items-center justify-center gap-2 rounded-md bg-indigo-500 hover:bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors">
              Open Workspace <ArrowRight className="h-4 w-4" />
            </button>
          </Link>
        ) : (
          <button disabled className="flex w-full items-center justify-center gap-2 rounded-md bg-white/5 px-4 py-2 text-sm font-medium text-zinc-500 cursor-not-allowed">
            {repository.status === 'failed' ? 'Failed' : 'Processing...'}
          </button>
        )}
      </CardFooter>
    </Card>
  );
}
