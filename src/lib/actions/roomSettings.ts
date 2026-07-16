"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function updateRoomName(roomId: string, formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return;
  const supabase = await createClient();
  await supabase.from("rooms").update({ name }).eq("id", roomId);
  revalidatePath(`/rooms/${roomId}`, "layout");
}

export async function updateRoomPassword(roomId: string, formData: FormData) {
  const requirePassword = formData.get("requirePassword") === "on";
  const password = String(formData.get("password") ?? "");
  const supabase = await createClient();
  await supabase.rpc("set_room_password", {
    p_room_id: roomId,
    p_password: password,
    p_require_password: requirePassword,
  });
  revalidatePath(`/rooms/${roomId}/settings/owner`);
}

export async function regenerateJoinCode(roomId: string) {
  const supabase = await createClient();
  await supabase.rpc("regenerate_room_join_code", { p_room_id: roomId });
  revalidatePath(`/rooms/${roomId}/settings/owner`);
  revalidatePath(`/rooms/${roomId}/settings`);
}

export async function regenerateInviteToken(roomId: string) {
  const supabase = await createClient();
  await supabase.rpc("regenerate_room_invite_token", { p_room_id: roomId });
  revalidatePath(`/rooms/${roomId}/settings/owner`);
  revalidatePath(`/rooms/${roomId}/settings`);
}

export async function toggleGrouping(roomId: string, formData: FormData) {
  const enabled = formData.get("groupingEnabled") === "on";
  const supabase = await createClient();
  await supabase.from("rooms").update({ grouping_enabled: enabled }).eq("id", roomId);
  revalidatePath(`/rooms/${roomId}`, "layout");
}

export async function kickMember(roomId: string, formData: FormData) {
  const userId = String(formData.get("userId") ?? "");
  const supabase = await createClient();
  await supabase.from("room_members").delete().eq("room_id", roomId).eq("user_id", userId);
  revalidatePath(`/rooms/${roomId}/settings/owner`);
}

export async function deleteRoom(roomId: string) {
  const supabase = await createClient();
  await supabase.from("rooms").delete().eq("id", roomId);
  redirect("/dashboard");
}
