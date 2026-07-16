import { createClient } from "@/lib/supabase/server";
import { updateDisplayName, saveGithubToken } from "@/lib/actions/profile";
import { leaveRoom } from "@/lib/actions/rooms";
import { ConfirmButton } from "@/components/ConfirmButton";
import { getSiteUrl } from "@/lib/site-url";

export default async function RoomSettingsPage({
  params,
}: {
  params: Promise<{ roomId: string }>;
}) {
  const { roomId } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", user!.id)
    .maybeSingle();

  const { data: membership } = await supabase
    .from("room_members")
    .select("role")
    .eq("room_id", roomId)
    .eq("user_id", user!.id)
    .maybeSingle();

  const { data: room } = await supabase
    .from("rooms")
    .select("join_code, invite_token")
    .eq("id", roomId)
    .maybeSingle();

  const { data: githubToken } = await supabase
    .from("github_tokens")
    .select("user_id")
    .eq("user_id", user!.id)
    .maybeSingle();

  const isOwner = membership?.role === "owner";
  const siteUrl = await getSiteUrl();

  return (
    <div className="space-y-8 max-w-md">
      <section>
        <h2 className="text-sm font-semibold text-black/60 dark:text-white/60 mb-3">表示名</h2>
        <form action={updateDisplayName} className="flex gap-2">
          <input
            name="displayName"
            defaultValue={profile?.display_name ?? ""}
            required
            className="flex-1 rounded-md border border-black/15 px-3 py-2 text-sm outline-none focus:border-black/40 dark:border-white/20 dark:focus:border-white/50"
          />
          <button
            type="submit"
            className="rounded-md bg-foreground text-background px-4 py-2 text-sm font-medium hover:opacity-90"
          >
            保存
          </button>
        </form>
      </section>

      <section>
        <h2 className="text-sm font-semibold text-black/60 dark:text-white/60 mb-3">招待情報</h2>
        <div className="space-y-2 text-sm rounded-md border border-black/10 dark:border-white/15 p-4">
          <p>
            参加コード: <span className="font-mono font-medium">{room?.join_code}</span>
          </p>
          <p className="break-all text-black/60 dark:text-white/60">
            招待URL: {`${siteUrl}/join/${room?.invite_token}`}
          </p>
        </div>
      </section>

      <section>
        <h2 className="text-sm font-semibold text-black/60 dark:text-white/60 mb-3">GitHub連携(非公開リポジトリ閲覧用・任意)</h2>
        <form action={saveGithubToken} className="space-y-2 rounded-md border border-black/10 dark:border-white/15 p-4">
          <p className="text-xs text-black/50 dark:text-white/50">
            {githubToken ? "トークンが登録されています。" : "未登録です。公開リポジトリの閲覧にはトークンは不要です。"}
          </p>
          <input
            name="token"
            type="password"
            placeholder="Personal Access Token(空欄で保存すると解除)"
            className="w-full rounded-md border border-black/15 px-3 py-2 text-sm outline-none focus:border-black/40 dark:border-white/20 dark:focus:border-white/50"
          />
          <button
            type="submit"
            className="rounded-md border border-black/20 dark:border-white/25 px-3 py-1.5 text-xs font-medium hover:bg-black/5 dark:hover:bg-white/10"
          >
            保存
          </button>
        </form>
      </section>

      {!isOwner && (
        <section>
          <h2 className="text-sm font-semibold text-black/60 dark:text-white/60 mb-3">ルームから退出</h2>
          <form action={leaveRoom}>
            <input type="hidden" name="roomId" value={roomId} />
            <ConfirmButton
              confirmMessage="このルームから退出しますか？再度参加するにはコードまたは招待URLが必要です。"
              className="rounded-md border border-red-300 text-red-600 px-4 py-2 text-sm font-medium hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950"
            >
              退出する
            </ConfirmButton>
          </form>
        </section>
      )}
    </div>
  );
}
