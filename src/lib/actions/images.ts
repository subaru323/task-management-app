"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function createImageFolder(roomId: string, formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase.from("image_folders").insert({ room_id: roomId, name, created_by: user.id });
  revalidatePath(`/rooms/${roomId}/images`);
}

export async function deleteImageFolder(roomId: string, formData: FormData) {
  const folderId = String(formData.get("folderId") ?? "");
  const supabase = await createClient();

  const { data: images } = await supabase.from("images").select("storage_path").eq("folder_id", folderId);
  if (images && images.length > 0) {
    await supabase.storage.from("room-images").remove(images.map((i) => i.storage_path));
  }

  await supabase.from("image_folders").delete().eq("id", folderId);
  revalidatePath(`/rooms/${roomId}/images`);
}

export async function uploadImage(roomId: string, folderId: string, formData: FormData) {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const ext = file.name.includes(".") ? file.name.split(".").pop() : undefined;
  const storagePath = `${roomId}/${folderId}/${crypto.randomUUID()}${ext ? `.${ext}` : ""}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error: uploadError } = await supabase.storage
    .from("room-images")
    .upload(storagePath, buffer, { contentType: file.type || "application/octet-stream" });
  if (uploadError) return;

  await supabase.from("images").insert({
    folder_id: folderId,
    room_id: roomId,
    storage_path: storagePath,
    file_name: file.name,
    uploaded_by: user.id,
  });
  revalidatePath(`/rooms/${roomId}/images/${folderId}`);
}

export async function deleteImage(roomId: string, folderId: string, formData: FormData) {
  const imageId = String(formData.get("imageId") ?? "");
  const storagePath = String(formData.get("storagePath") ?? "");

  const supabase = await createClient();
  await supabase.storage.from("room-images").remove([storagePath]);
  await supabase.from("images").delete().eq("id", imageId);
  revalidatePath(`/rooms/${roomId}/images/${folderId}`);
}
