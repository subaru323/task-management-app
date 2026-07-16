import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/lib/actions/auth";
import { createRoom, leaveRoom } from "@/lib/actions/rooms";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: memberships } = await supabase
    .from("room_members")
    .select("role, joined_at, rooms(id, name, grouping_enabled)")
    .eq("user_id", user?.id ?? "")
    .order("joined_at", { ascending: false });

  return (
    <div className="flex-1 px-6 py-10 max-w-4xl mx-auto w-full">
      <header className="flex items-center justify-between mb-8">
        <h1 className="text-xl font-semibold">マイルーム</h1>
        <div className="flex items-center gap-3 text-sm text-black/60 dark:text-white/60">
          <span>{user?.email}</span>
          <form action={signOut}>
            <button type="submit" className="underline underline-offset-2 hover:text-black dark:hover:text-white">
              ログアウト
            </button>
          </form>
        </div>
      </header>

      {error && (
        <p className="mb-6 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      )}

      <section className="mb-10">
        <h2 className="text-sm font-semibold text-black/60 dark:text-white/60 mb-3">参加済みルーム</h2>
        {!memberships || memberships.length === 0 ? (
          <p className="text-sm text-black/50 dark:text-white/50">まだ参加しているルームがありません。</p>
        ) : (
          <ul className="space-y-2">
            {memberships.map((m) => {
              const room = m.rooms;
              if (!room) return null;
              return (
                <li
                  key={room.id}
                  className="flex items-center justify-between rounded-md border border-black/10 dark:border-white/15 px-4 py-3"
                >
                  <Link href={`/rooms/${room.id}`} className="font-medium hover:underline">
                    {room.name}
                    {m.role === "owner" && (
                      <span className="ml-2 rounded-full bg-black/5 dark:bg-white/10 px-2 py-0.5 text-xs text-black/60 dark:text-white/60">
                        オーナー
                      </span>
                    )}
                  </Link>
                  {m.role !== "owner" && (
                    <form action={leaveRoom}>
                      <input type="hidden" name="roomId" value={room.id} />
                      <button
                        type="submit"
                        className="text-xs text-black/50 hover:text-red-600 dark:text-white/50 dark:hover:text-red-400"
                      >
                        退出する
                      </button>
                    </form>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <div className="grid gap-8 sm:grid-cols-2">
        <section>
          <h2 className="text-sm font-semibold text-black/60 dark:text-white/60 mb-3">ルームを作成</h2>
          <form action={createRoom} className="space-y-3 rounded-md border border-black/10 dark:border-white/15 p-4">
            <div>
              <label htmlFor="name" className="block text-sm font-medium mb-1">
                ルーム名
              </label>
              <input
                id="name"
                name="name"
                type="text"
                required
                className="w-full rounded-md border border-black/15 px-3 py-2 text-sm outline-none focus:border-black/40 dark:border-white/20 dark:focus:border-white/50"
              />
            </div>
            <div className="flex items-center gap-2">
              <input id="requirePassword" name="requirePassword" type="checkbox" className="h-4 w-4" />
              <label htmlFor="requirePassword" className="text-sm">
                参加パスワードを設定する
              </label>
            </div>
            <div>
              <input
                name="password"
                type="password"
                placeholder="パスワード(任意)"
                className="w-full rounded-md border border-black/15 px-3 py-2 text-sm outline-none focus:border-black/40 dark:border-white/20 dark:focus:border-white/50"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-md bg-foreground text-background py-2 text-sm font-medium hover:opacity-90"
            >
              作成する
            </button>
          </form>
        </section>

        <section>
          <h2 className="text-sm font-semibold text-black/60 dark:text-white/60 mb-3">コードでルームに参加</h2>
          <div className="space-y-3 rounded-md border border-black/10 dark:border-white/15 p-4">
            <p className="text-sm text-black/60 dark:text-white/60">
              招待コードをお持ちの方はこちら
            </p>
            <Link
              href="/join"
              className="block w-full rounded-md border border-black/20 dark:border-white/25 py-2 text-center text-sm font-medium hover:bg-black/5 dark:hover:bg-white/10"
            >
              参加ページへ
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
