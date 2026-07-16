import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { addRepository, deleteRepository } from "@/lib/actions/repositories";

export default async function RepositoriesPage({
  params,
}: {
  params: Promise<{ roomId: string }>;
}) {
  const { roomId } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: membership } = await supabase
    .from("room_members")
    .select("role")
    .eq("room_id", roomId)
    .eq("user_id", user!.id)
    .maybeSingle();
  const isOwner = membership?.role === "owner";

  const { data: repos } = await supabase
    .from("room_repositories")
    .select("id, owner, repo, default_branch, added_by")
    .eq("room_id", roomId)
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-8">
      <section>
        <h2 className="text-sm font-semibold text-black/60 dark:text-white/60 mb-3">リポジトリを追加</h2>
        <form action={addRepository.bind(null, roomId)} className="flex gap-2">
          <input
            name="ownerRepo"
            required
            placeholder="owner/repo または GitHub URL"
            className="flex-1 rounded-md border border-black/15 px-3 py-2 text-sm outline-none focus:border-black/40 dark:border-white/20 dark:focus:border-white/50"
          />
          <button
            type="submit"
            className="rounded-md bg-foreground text-background px-4 py-2 text-sm font-medium hover:opacity-90"
          >
            追加
          </button>
        </form>
      </section>

      <section>
        {!repos || repos.length === 0 ? (
          <p className="text-sm text-black/50 dark:text-white/50">まだリポジトリが追加されていません。</p>
        ) : (
          <ul className="space-y-2">
            {repos.map((repo) => (
              <li
                key={repo.id}
                className="flex items-center justify-between rounded-md border border-black/10 dark:border-white/15 px-4 py-3"
              >
                <Link href={`/rooms/${roomId}/repositories/${repo.id}`} className="font-medium hover:underline">
                  {repo.owner}/{repo.repo}
                  <span className="ml-2 text-xs text-black/40 dark:text-white/40">{repo.default_branch}</span>
                </Link>
                {(isOwner || repo.added_by === user!.id) && (
                  <form action={deleteRepository.bind(null, roomId)}>
                    <input type="hidden" name="repoRowId" value={repo.id} />
                    <button type="submit" className="text-xs text-red-600 hover:underline dark:text-red-400">
                      削除
                    </button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
