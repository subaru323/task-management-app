import { createClient } from "@/lib/supabase/server";
import { TaskBoard } from "@/components/TaskBoard";

export default async function RoomPage({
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

  const { data: tasks } = await supabase
    .from("tasks")
    .select("id, title, description, status, created_at, created_by, author:profiles!tasks_created_by_fkey(display_name)")
    .eq("room_id", roomId)
    .order("created_at", { ascending: false });

  const taskItems = (tasks ?? []).map((t) => ({
    id: t.id,
    title: t.title,
    description: t.description,
    status: t.status,
    created_at: t.created_at,
    created_by: t.created_by,
    author_name: t.author?.display_name ?? null,
  }));

  return (
    <TaskBoard
      roomId={roomId}
      initialTasks={taskItems}
      currentUserId={user!.id}
      isOwner={membership?.role === "owner"}
    />
  );
}
