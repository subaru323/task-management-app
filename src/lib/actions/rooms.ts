"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

function mapJoinError(message?: string) {
  if (!message) return "参加に失敗しました";
  if (message.includes("room not found")) return "ルームが見つかりません";
  if (message.includes("incorrect password")) return "パスワードが正しくありません";
  if (message.includes("authentication required")) return "ログインが必要です";
  return message;
}

export async function createRoom(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const requirePassword = formData.get("requirePassword") === "on";
  const password = String(formData.get("password") ?? "");

  const supabase = await createClient();
  const { data: room, error } = await supabase.rpc("create_room", {
    p_name: name,
    p_password: password,
    p_require_password: requirePassword,
  });

  if (error || !room) {
    redirect(`/dashboard?error=${encodeURIComponent(error?.message ?? "ルームの作成に失敗しました")}`);
  }

  redirect(`/rooms/${room.id}`);
}

export async function joinRoomByCode(formData: FormData) {
  const code = String(formData.get("code") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  const supabase = await createClient();
  const { data: room, error } = await supabase.rpc("join_room_by_code", {
    p_code: code,
    p_password: password,
  });

  if (error || !room) {
    redirect(`/join?error=${encodeURIComponent(mapJoinError(error?.message))}`);
  }

  redirect(`/rooms/${room.id}`);
}

export async function joinRoomByToken(token: string, formData: FormData) {
  const password = String(formData.get("password") ?? "");

  const supabase = await createClient();
  const { data: room, error } = await supabase.rpc("join_room_by_token", {
    p_token: token,
    p_password: password,
  });

  if (error || !room) {
    redirect(`/join/${token}?error=${encodeURIComponent(mapJoinError(error?.message))}`);
  }

  redirect(`/rooms/${room.id}`);
}

export async function leaveRoom(formData: FormData) {
  const roomId = String(formData.get("roomId") ?? "");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  await supabase.from("room_members").delete().eq("room_id", roomId).eq("user_id", user.id);
  redirect("/dashboard");
}
