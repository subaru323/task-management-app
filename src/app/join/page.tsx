import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { joinRoomByCode } from "@/lib/actions/rooms";

export default async function JoinPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <div className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        <h1 className="text-2xl font-semibold text-center mb-8">ルームに参加</h1>

        {error && (
          <p className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
        )}

        {!user ? (
          <p className="text-sm text-black/60 dark:text-white/60 text-center">
            参加するには
            <Link href="/login?redirectTo=/join" className="underline underline-offset-2 mx-1">
              ログイン
            </Link>
            または
            <Link href="/signup?redirectTo=/join" className="underline underline-offset-2 mx-1">
              新規登録
            </Link>
            してください。
          </p>
        ) : (
          <form action={joinRoomByCode} className="space-y-4">
            <div>
              <label htmlFor="code" className="block text-sm font-medium mb-1">
                招待コード
              </label>
              <input
                id="code"
                name="code"
                type="text"
                required
                autoCapitalize="characters"
                className="w-full rounded-md border border-black/15 px-3 py-2 text-sm uppercase outline-none focus:border-black/40 dark:border-white/20 dark:focus:border-white/50"
              />
            </div>
            <div>
              <label htmlFor="password" className="block text-sm font-medium mb-1">
                パスワード(設定されている場合)
              </label>
              <input
                id="password"
                name="password"
                type="password"
                className="w-full rounded-md border border-black/15 px-3 py-2 text-sm outline-none focus:border-black/40 dark:border-white/20 dark:focus:border-white/50"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-md bg-foreground text-background py-2 text-sm font-medium hover:opacity-90"
            >
              参加する
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
