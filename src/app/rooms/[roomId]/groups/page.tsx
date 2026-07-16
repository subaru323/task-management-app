import { createClient } from "@/lib/supabase/server";
import { createGroup, deleteGroup, addGroupMember, removeGroupMember } from "@/lib/actions/groups";

export default async function GroupsPage({
  params,
}: {
  params: Promise<{ roomId: string }>;
}) {
  const { roomId } = await params;
  const supabase = await createClient();

  const { data: room } = await supabase.from("rooms").select("grouping_enabled").eq("id", roomId).maybeSingle();

  if (!room?.grouping_enabled) {
    return (
      <p className="text-sm text-black/60 dark:text-white/60">
        グループ機能は現在無効になっています。ルームオーナーが「オーナー設定」から有効にできます。
      </p>
    );
  }

  const { data: groups } = await supabase
    .from("groups")
    .select(
      "id, name, group_members(id, user_id, display_name, is_placeholder, profiles(display_name))"
    )
    .eq("room_id", roomId)
    .order("position", { ascending: true });

  const { data: roomMembers } = await supabase
    .from("room_members")
    .select("user_id, profiles(display_name)")
    .eq("room_id", roomId);

  return (
    <div className="space-y-8">
      <section>
        <h2 className="text-sm font-semibold text-black/60 dark:text-white/60 mb-3">新しいグループを作成</h2>
        <form action={createGroup.bind(null, roomId)} className="flex gap-2">
          <input
            name="name"
            required
            placeholder="グループ名"
            className="flex-1 rounded-md border border-black/15 px-3 py-2 text-sm outline-none focus:border-black/40 dark:border-white/20 dark:focus:border-white/50"
          />
          <button
            type="submit"
            className="rounded-md bg-foreground text-background px-4 py-2 text-sm font-medium hover:opacity-90"
          >
            作成
          </button>
        </form>
      </section>

      <section className="space-y-4">
        {!groups || groups.length === 0 ? (
          <p className="text-sm text-black/50 dark:text-white/50">まだグループがありません。</p>
        ) : (
          groups.map((group) => (
            <div key={group.id} className="rounded-md border border-black/10 dark:border-white/15 p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-medium">{group.name}</h3>
                <form action={deleteGroup.bind(null, roomId)}>
                  <input type="hidden" name="groupId" value={group.id} />
                  <button type="submit" className="text-xs text-red-600 hover:underline dark:text-red-400">
                    グループを削除
                  </button>
                </form>
              </div>

              <ul className="flex flex-wrap gap-2 mb-3">
                {group.group_members.length === 0 ? (
                  <li className="text-xs text-black/40 dark:text-white/40">メンバー未設定</li>
                ) : (
                  group.group_members.map((member) => (
                    <li
                      key={member.id}
                      className="flex items-center gap-1.5 rounded-full bg-black/5 dark:bg-white/10 px-3 py-1 text-xs"
                    >
                      <span>
                        {member.is_placeholder ? member.display_name : member.profiles?.display_name}
                        {member.is_placeholder && <span className="ml-1 text-black/40 dark:text-white/40">(仮)</span>}
                      </span>
                      <form action={removeGroupMember.bind(null, roomId)}>
                        <input type="hidden" name="memberId" value={member.id} />
                        <button type="submit" className="text-black/40 hover:text-red-600 dark:text-white/40 dark:hover:text-red-400">
                          ×
                        </button>
                      </form>
                    </li>
                  ))
                )}
              </ul>

              <form action={addGroupMember.bind(null, roomId, group.id)} className="flex flex-wrap items-center gap-2">
                <select
                  name="userId"
                  defaultValue=""
                  className="rounded-md border border-black/15 px-2 py-1.5 text-xs outline-none focus:border-black/40 dark:border-white/20 dark:focus:border-white/50 dark:bg-transparent"
                >
                  <option value="">ルームメンバーから選択...</option>
                  {(roomMembers ?? []).map((rm) => (
                    <option key={rm.user_id} value={rm.user_id}>
                      {rm.profiles?.display_name}
                    </option>
                  ))}
                </select>
                <span className="text-xs text-black/40 dark:text-white/40">または</span>
                <input
                  name="displayName"
                  placeholder="仮メンバー名(ルーム未参加者)"
                  className="rounded-md border border-black/15 px-2 py-1.5 text-xs outline-none focus:border-black/40 dark:border-white/20 dark:focus:border-white/50"
                />
                <button
                  type="submit"
                  className="rounded-md border border-black/20 dark:border-white/25 px-3 py-1.5 text-xs font-medium hover:bg-black/5 dark:hover:bg-white/10"
                >
                  追加
                </button>
              </form>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
