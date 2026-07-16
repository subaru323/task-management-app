import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  updateRoomName,
  updateRoomPassword,
  regenerateJoinCode,
  regenerateInviteToken,
  toggleGrouping,
  kickMember,
  deleteRoom,
} from "@/lib/actions/roomSettings";
import { ConfirmButton } from "@/components/ConfirmButton";
import { getSiteUrl } from "@/lib/site-url";

export default async function OwnerSettingsPage({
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
  if (membership?.role !== "owner") notFound();

  const { data: room } = await supabase.from("rooms").select("*").eq("id", roomId).maybeSingle();
  if (!room) notFound();

  const siteUrl = await getSiteUrl();

  const { data: members } = await supabase
    .from("room_members")
    .select("user_id, role, joined_at, profiles(display_name)")
    .eq("room_id", roomId)
    .order("joined_at", { ascending: true });

  return (
    <div className="space-y-8 max-w-md">
      <section>
        <h2 className="text-sm font-semibold text-black/60 dark:text-white/60 mb-3">ルーム名</h2>
        <form action={updateRoomName.bind(null, roomId)} className="flex gap-2">
          <input
            name="name"
            defaultValue={room.name}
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
        <h2 className="text-sm font-semibold text-black/60 dark:text-white/60 mb-3">参加パスワード</h2>
        <form action={updateRoomPassword.bind(null, roomId)} className="space-y-2 rounded-md border border-black/10 dark:border-white/15 p-4">
          <div className="flex items-center gap-2">
            <input
              id="requirePassword"
              name="requirePassword"
              type="checkbox"
              defaultChecked={room.require_password}
              className="h-4 w-4"
            />
            <label htmlFor="requirePassword" className="text-sm">
              参加にパスワードを必須にする
            </label>
          </div>
          <input
            name="password"
            type="password"
            placeholder={room.require_password ? "変更する場合のみ入力" : "パスワードを設定"}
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

      <section>
        <h2 className="text-sm font-semibold text-black/60 dark:text-white/60 mb-3">招待</h2>
        <div className="space-y-3 rounded-md border border-black/10 dark:border-white/15 p-4 text-sm">
          <div className="flex items-center justify-between">
            <span>
              参加コード: <span className="font-mono font-medium">{room.join_code}</span>
            </span>
            <form action={regenerateJoinCode.bind(null, roomId)}>
              <button type="submit" className="text-xs underline underline-offset-2">
                再発行
              </button>
            </form>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="break-all text-black/60 dark:text-white/60">
              {`${siteUrl}/join/${room.invite_token}`}
            </span>
            <form action={regenerateInviteToken.bind(null, roomId)}>
              <button type="submit" className="shrink-0 text-xs underline underline-offset-2">
                再発行
              </button>
            </form>
          </div>
        </div>
      </section>

      <section>
        <h2 className="text-sm font-semibold text-black/60 dark:text-white/60 mb-3">グループ機能</h2>
        <form
          action={toggleGrouping.bind(null, roomId)}
          className="flex items-center gap-2 rounded-md border border-black/10 dark:border-white/15 p-4"
        >
          <input
            id="groupingEnabled"
            name="groupingEnabled"
            type="checkbox"
            defaultChecked={room.grouping_enabled}
            className="h-4 w-4"
          />
          <label htmlFor="groupingEnabled" className="flex-1 text-sm">
            グループ分けページを有効にする
          </label>
          <button
            type="submit"
            className="rounded-md border border-black/20 dark:border-white/25 px-3 py-1.5 text-xs font-medium hover:bg-black/5 dark:hover:bg-white/10"
          >
            保存
          </button>
        </form>
      </section>

      <section>
        <h2 className="text-sm font-semibold text-black/60 dark:text-white/60 mb-3">メンバー管理</h2>
        <ul className="divide-y divide-black/10 dark:divide-white/10 rounded-md border border-black/10 dark:border-white/15">
          {(members ?? []).map((m) => (
            <li key={m.user_id} className="flex items-center justify-between px-4 py-2.5 text-sm">
              <span>
                {m.profiles?.display_name}
                {m.role === "owner" && (
                  <span className="ml-2 rounded-full bg-black/5 dark:bg-white/10 px-2 py-0.5 text-xs text-black/60 dark:text-white/60">
                    オーナー
                  </span>
                )}
              </span>
              {m.role !== "owner" && (
                <form action={kickMember.bind(null, roomId)}>
                  <input type="hidden" name="userId" value={m.user_id} />
                  <ConfirmButton
                    confirmMessage={`${m.profiles?.display_name}さんをルームから削除しますか？`}
                    className="text-xs text-red-600 hover:underline dark:text-red-400"
                  >
                    削除
                  </ConfirmButton>
                </form>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-sm font-semibold text-red-600 dark:text-red-400 mb-3">危険な操作</h2>
        <form action={deleteRoom.bind(null, roomId)}>
          <ConfirmButton
            confirmMessage="ルームを削除しますか？タスク・グループ・リポジトリ・画像を含むすべてのデータが完全に削除され、元に戻せません。"
            className="rounded-md border border-red-300 text-red-600 px-4 py-2 text-sm font-medium hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950"
          >
            このルームを削除する
          </ConfirmButton>
        </form>
      </section>
    </div>
  );
}
