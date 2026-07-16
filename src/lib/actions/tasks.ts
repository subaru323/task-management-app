"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function addTask(roomId: string, formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase.from("tasks").insert({ room_id: roomId, title, created_by: user.id });
  revalidatePath(`/rooms/${roomId}`);
}

export async function updateTaskDescription(roomId: string, taskId: string, formData: FormData) {
  const description = String(formData.get("description") ?? "");
  const supabase = await createClient();
  await supabase.from("tasks").update({ description }).eq("id", taskId);
  revalidatePath(`/rooms/${roomId}`);
}

export async function setTaskStatus(roomId: string, taskId: string, status: "todo" | "done") {
  const supabase = await createClient();
  await supabase.from("tasks").update({ status }).eq("id", taskId);
  revalidatePath(`/rooms/${roomId}`);
}

export async function deleteTask(roomId: string, formData: FormData) {
  const taskId = String(formData.get("taskId") ?? "");
  const supabase = await createClient();
  await supabase.from("tasks").delete().eq("id", taskId);
  revalidatePath(`/rooms/${roomId}`);
}
