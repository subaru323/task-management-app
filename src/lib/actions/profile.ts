"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function updateDisplayName(formData: FormData) {
  const displayName = String(formData.get("displayName") ?? "").trim();
  if (!displayName) return;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase.from("profiles").update({ display_name: displayName }).eq("id", user.id);
  revalidatePath("/", "layout");
}

export async function saveGithubToken(formData: FormData) {
  const token = String(formData.get("token") ?? "").trim();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  if (!token) {
    await supabase.from("github_tokens").delete().eq("user_id", user.id);
  } else {
    await supabase.from("github_tokens").upsert({ user_id: user.id, token });
  }
  revalidatePath("/", "layout");
}
