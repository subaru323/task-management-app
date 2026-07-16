import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function RoomLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ roomId: string }>;
}) {
  const { roomId } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) notFound();

  const { data: room } = await supabase.from("rooms").select("*").eq("id", roomId).maybeSingle();
  if (!room) notFound();

  const { data: membership } = await supabase
    .from("room_members")
    .select("role")
    .eq("room_id", roomId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!membership) notFound();

  const isOwner = membership.role === "owner";

  const tabs = [
    { href: `/rooms/${roomId}`, label: "タスク" },
    ...(room.grouping_enabled ? [{ href: `/rooms/${roomId}/groups`, label: "グループ" }] : []),
    { href: `/rooms/${roomId}/repositories`, label: "リポジトリ" },
    { href: `/rooms/${roomId}/images`, label: "画像" },
    { href: `/rooms/${roomId}/settings`, label: "設定" },
    ...(isOwner ? [{ href: `/rooms/${roomId}/settings/owner`, label: "オーナー設定" }] : []),
  ];

  return (
    <div className="flex-1 px-6 py-10 max-w-4xl mx-auto w-full">
      <header className="mb-6">
        <Link href="/dashboard" className="text-sm text-black/50 hover:underline dark:text-white/50">
          ← マイルーム
        </Link>
        <h1 className="text-xl font-semibold mt-2">{room.name}</h1>
        <nav className="mt-4 flex flex-wrap gap-4 border-b border-black/10 dark:border-white/15 pb-3">
          {tabs.map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              className="text-sm text-black/60 hover:text-black dark:text-white/60 dark:hover:text-white"
            >
              {tab.label}
            </Link>
          ))}
        </nav>
      </header>
      {children}
    </div>
  );
}
