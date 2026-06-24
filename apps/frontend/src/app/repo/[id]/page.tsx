import { RepoSidebar } from "@/components/repo/RepoSidebar";
import { ChatInterface } from "@/components/repo/ChatInterface";

export default async function RepositoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <div className="flex flex-1 overflow-hidden">
      <RepoSidebar repoId={id} />
      <ChatInterface repoId={id} />
    </div>
  );
}
