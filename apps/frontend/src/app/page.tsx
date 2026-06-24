import { UploadCard } from "@/components/dashboard/UploadCard";
import { ImportCard } from "@/components/dashboard/ImportCard";
import { RepositoryList } from "@/components/dashboard/RepositoryList";

export default function DashboardPage() {
  return (
    <div className="container mx-auto px-4 py-12 max-w-6xl">
      <div className="mb-12">
        <h1 className="text-3xl font-bold tracking-tight text-white mb-3">CodeLens Workspaces</h1>
        <p className="text-zinc-400 max-w-2xl text-lg">
          Upload your codebase as a ZIP file or import a public GitHub repository, and our generative AI pipeline will chunk, embed, and index it for seamless semantic conversations.
        </p>
      </div>

      <div className="mb-16 grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">
        <UploadCard />
        <ImportCard />
      </div>

      <div className="space-y-6">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <h2 className="text-xl font-semibold text-zinc-100 tracking-tight">Your Repositories</h2>
        </div>
        <RepositoryList />
      </div>
    </div>
  );
}
