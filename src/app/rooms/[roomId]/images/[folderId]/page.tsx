import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { uploadImage, deleteImage } from "@/lib/actions/images";

export default async function ImageFolderPage({
  params,
}: {
  params: Promise<{ roomId: string; folderId: string }>;
}) {
  const { roomId, folderId } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: folder } = await supabase
    .from("image_folders")
    .select("id, name")
    .eq("id", folderId)
    .eq("room_id", roomId)
    .maybeSingle();
  if (!folder) notFound();

  const { data: membership } = await supabase
    .from("room_members")
    .select("role")
    .eq("room_id", roomId)
    .eq("user_id", user!.id)
    .maybeSingle();
  const isOwner = membership?.role === "owner";

  const { data: images } = await supabase
    .from("images")
    .select("id, storage_path, file_name, uploaded_by")
    .eq("folder_id", folderId)
    .order("created_at", { ascending: false });

  const imagesWithUrls = await Promise.all(
    (images ?? []).map(async (image) => {
      const { data: signed } = await supabase.storage
        .from("room-images")
        .createSignedUrl(image.storage_path, 60 * 60);
      return { ...image, url: signed?.signedUrl ?? null };
    })
  );

  return (
    <div>
      <Link
        href={`/rooms/${roomId}/images`}
        className="text-sm text-black/50 hover:underline dark:text-white/50"
      >
        ← 画像フォルダ一覧
      </Link>
      <h2 className="text-lg font-semibold mt-2 mb-4">{folder.name}</h2>

      <form
        action={uploadImage.bind(null, roomId, folderId)}
        className="flex items-center gap-2 mb-6"
      >
        <input
          type="file"
          name="file"
          accept="image/*"
          required
          className="flex-1 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-foreground file:text-background file:px-3 file:py-1.5 file:text-sm file:font-medium"
        />
        <button
          type="submit"
          className="rounded-md bg-foreground text-background px-4 py-2 text-sm font-medium hover:opacity-90"
        >
          アップロード
        </button>
      </form>

      {imagesWithUrls.length === 0 ? (
        <p className="text-sm text-black/50 dark:text-white/50">まだ画像がありません。</p>
      ) : (
        <ul className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {imagesWithUrls.map((image) => (
            <li key={image.id} className="space-y-1">
              <div className="aspect-square overflow-hidden rounded-md border border-black/10 dark:border-white/15 bg-black/[0.02] dark:bg-white/[0.03]">
                {image.url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={image.url} alt={image.file_name} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs text-black/30">
                    読み込み失敗
                  </div>
                )}
              </div>
              <p className="truncate text-xs text-black/50 dark:text-white/50">{image.file_name}</p>
              {(isOwner || image.uploaded_by === user!.id) && (
                <form action={deleteImage.bind(null, roomId, folderId)}>
                  <input type="hidden" name="imageId" value={image.id} />
                  <input type="hidden" name="storagePath" value={image.storage_path} />
                  <button type="submit" className="text-xs text-red-600 hover:underline dark:text-red-400">
                    削除
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
