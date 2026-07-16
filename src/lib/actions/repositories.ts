"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { fetchRepoMetadata } from "@/lib/github";

export async function addRepository(roomId: string, formData: FormData) {
  const input = String(formData.get("ownerRepo") ?? "").trim();
  const match = input.match(/(?:github\.com\/)?([^/\s]+)\/([^/\s]+?)(?:\.git)?\/?$/);
  if (!match) return;
  const [, owner, repo] = match;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const meta = await fetchRepoMetadata(owner, repo);

  await supabase.from("room_repositories").insert({
    room_id: roomId,
    owner,
    repo,
    default_branch: meta?.default_branch ?? "main",
    added_by: user.id,
  });
  revalidatePath(`/rooms/${roomId}/repositories`);
}

export async function deleteRepository(roomId: string, formData: FormData) {
  const repoRowId = String(formData.get("repoRowId") ?? "");
  const supabase = await createClient();
  await supabase.from("room_repositories").delete().eq("id", repoRowId);
  revalidatePath(`/rooms/${roomId}/repositories`);
}
