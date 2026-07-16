import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { fetchRepoContents } from "@/lib/github";

const TEXT_EXTENSIONS = /\.(md|txt|json|ya?ml|js|jsx|ts|tsx|css|scss|html|py|rb|go|rs|java|c|cpp|h|hpp|sh|env|gitignore|toml|xml|sql|astro|vue|svelte)$/i;

export default async function RepositoryBrowsePage({
  params,
}: {
  params: Promise<{ roomId: string; repoId: string; path?: string[] }>;
}) {
  const { roomId, repoId, path: pathSegments } = await params;
  const path = (pathSegments ?? []).join("/");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: repoRow } = await supabase
    .from("room_repositories")
    .select("owner, repo, default_branch")
    .eq("id", repoId)
    .eq("room_id", roomId)
    .maybeSingle();
  if (!repoRow) notFound();

  const { data: tokenRow } = await supabase
    .from("github_tokens")
    .select("token")
    .eq("user_id", user!.id)
    .maybeSingle();

  const result = await fetchRepoContents(repoRow.owner, repoRow.repo, path, repoRow.default_branch, tokenRow?.token);

  const breadcrumbSegments = path ? path.split("/") : [];
  const githubUrl = `https://github.com/${repoRow.owner}/${repoRow.repo}${path ? `/blob/${repoRow.default_branch}/${path}` : ""}`;

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <nav className="text-sm text-black/60 dark:text-white/60 flex flex-wrap items-center gap-1">
          <Link href={`/rooms/${roomId}/repositories`} className="hover:underline">
            リポジトリ一覧
          </Link>
          <span>/</span>
          <Link href={`/rooms/${roomId}/repositories/${repoId}`} className="hover:underline">
            {repoRow.owner}/{repoRow.repo}
          </Link>
          {breadcrumbSegments.map((seg, i) => {
            const href = `/rooms/${roomId}/repositories/${repoId}/${breadcrumbSegments.slice(0, i + 1).join("/")}`;
            return (
              <span key={href} className="flex items-center gap-1">
                <span>/</span>
                <Link href={href} className="hover:underline">
                  {seg}
                </Link>
              </span>
            );
          })}
        </nav>
        <a
          href={githubUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-black/40 hover:text-black dark:text-white/40 dark:hover:text-white"
        >
          GitHubで見る ↗
        </a>
      </div>

      {result.kind === "not_found" && (
        <p className="text-sm text-red-600 dark:text-red-400">パスが見つかりませんでした。</p>
      )}

      {result.kind === "error" && (
        <p className="text-sm text-red-600 dark:text-red-400">{result.message}</p>
      )}

      {result.kind === "dir" && (
        <ul className="divide-y divide-black/10 dark:divide-white/10 rounded-md border border-black/10 dark:border-white/15">
          {[...result.entries]
            .sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === "dir" ? -1 : 1))
            .map((entry) => (
              <li key={entry.sha}>
                <Link
                  href={`/rooms/${roomId}/repositories/${repoId}/${entry.path}`}
                  className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-black/[0.03] dark:hover:bg-white/[0.05]"
                >
                  <span>{entry.type === "dir" ? "📁" : "📄"}</span>
                  <span>{entry.name}</span>
                </Link>
              </li>
            ))}
          {result.entries.length === 0 && (
            <li className="px-4 py-2.5 text-sm text-black/40 dark:text-white/40">空のディレクトリです。</li>
          )}
        </ul>
      )}

      {result.kind === "file" && (
        <div>
          {result.file.encoding === "base64" && result.file.content ? (
            TEXT_EXTENSIONS.test(result.file.name) || result.file.size < 200_000 ? (
              <pre className="overflow-x-auto rounded-md border border-black/10 dark:border-white/15 bg-black/[0.02] dark:bg-white/[0.03] p-4 text-xs leading-relaxed whitespace-pre-wrap break-words">
                {Buffer.from(result.file.content, "base64").toString("utf-8")}
              </pre>
            ) : (
              <p className="text-sm text-black/50 dark:text-white/50">
                ファイルサイズが大きいためプレビューできません。GitHubで確認してください。
              </p>
            )
          ) : (
            <p className="text-sm text-black/50 dark:text-white/50">このファイルはプレビューできません。</p>
          )}
        </div>
      )}
    </div>
  );
}
