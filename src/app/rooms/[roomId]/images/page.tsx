import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { createImageFolder, deleteImageFolder } from "@/lib/actions/images";

export default async function ImagesPage({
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

  const { data: folders } = await supabase
    .from("image_folders")
    .select("id, name, created_by, images(count)")
    .eq("room_id", roomId)
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-8">
      <section>
        <h2 className="text-sm font-semibold text-black/60 dark:text-white/60 mb-3">フォルダを作成</h2>
        <form action={createImageFolder.bind(null, roomId)} className="flex gap-2">
          <input
            name="name"
            required
            placeholder="フォルダ名"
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

      <section>
        {!folders || folders.length === 0 ? (
          <p className="text-sm text-black/50 dark:text-white/50">まだフォルダがありません。</p>
        ) : (
          <ul className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {folders.map((folder) => (
              <li key={folder.id} className="rounded-md border border-black/10 dark:border-white/15 p-4">
                <Link href={`/rooms/${roomId}/images/${folder.id}`} className="block font-medium hover:underline">
                  📁 {folder.name}
                </Link>
                <p className="text-xs text-black/40 dark:text-white/40 mt-1">
                  {folder.images[0]?.count ?? 0}枚
                </p>
                {(isOwner || folder.created_by === user!.id) && (
                  <form action={deleteImageFolder.bind(null, roomId)} className="mt-2">
                    <input type="hidden" name="folderId" value={folder.id} />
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
