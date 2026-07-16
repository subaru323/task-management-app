"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function createGroup(roomId: string, formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return;

  const supabase = await createClient();
  const { count } = await supabase
    .from("groups")
    .select("id", { count: "exact", head: true })
    .eq("room_id", roomId);

  await supabase.from("groups").insert({ room_id: roomId, name, position: count ?? 0 });
  revalidatePath(`/rooms/${roomId}/groups`);
}

export async function deleteGroup(roomId: string, formData: FormData) {
  const groupId = String(formData.get("groupId") ?? "");
  const supabase = await createClient();
  await supabase.from("groups").delete().eq("id", groupId);
  revalidatePath(`/rooms/${roomId}/groups`);
}

export async function addGroupMember(roomId: string, groupId: string, formData: FormData) {
  const userId = String(formData.get("userId") ?? "").trim();
  const displayName = String(formData.get("displayName") ?? "").trim();
  const supabase = await createClient();

  if (userId) {
    await supabase
      .from("group_members")
      .upsert(
        { group_id: groupId, room_id: roomId, user_id: userId, is_placeholder: false },
        { onConflict: "group_id,user_id" }
      );
  } else if (displayName) {
    await supabase
      .from("group_members")
      .insert({ group_id: groupId, room_id: roomId, display_name: displayName, is_placeholder: true });
  }

  revalidatePath(`/rooms/${roomId}/groups`);
}

export async function removeGroupMember(roomId: string, formData: FormData) {
  const memberId = String(formData.get("memberId") ?? "");
  const supabase = await createClient();
  await supabase.from("group_members").delete().eq("id", memberId);
  revalidatePath(`/rooms/${roomId}/groups`);
}
