"use client";

import { useState, useTransition } from "react";
import { addTask, updateTaskDescription, setTaskStatus, deleteTask } from "@/lib/actions/tasks";

export type TaskItem = {
  id: string;
  title: string;
  description: string | null;
  status: string;
  created_at: string;
  created_by: string;
  author_name: string | null;
};

export function TaskBoard({
  roomId,
  initialTasks,
  currentUserId,
  isOwner,
}: {
  roomId: string;
  initialTasks: TaskItem[];
  currentUserId: string;
  isOwner: boolean;
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const boundAddTask = addTask.bind(null, roomId);

  return (
    <div>
      <form
        action={(formData) => startTransition(() => boundAddTask(formData))}
        className="flex gap-2 mb-6"
      >
        <input
          name="title"
          required
          placeholder="新しいタスクを入力..."
          className="flex-1 rounded-md border border-black/15 px-3 py-2 text-sm outline-none focus:border-black/40 dark:border-white/20 dark:focus:border-white/50"
        />
        <button
          type="submit"
          className="rounded-md bg-foreground text-background px-4 py-2 text-sm font-medium hover:opacity-90"
        >
          追加
        </button>
      </form>

      {initialTasks.length === 0 ? (
        <p className="text-sm text-black/50 dark:text-white/50">まだタスクがありません。</p>
      ) : (
        <ul className="space-y-2">
          {initialTasks.map((task) => {
            const expanded = expandedId === task.id;
            const canDelete = isOwner || task.created_by === currentUserId;
            const boundUpdateDescription = updateTaskDescription.bind(null, roomId, task.id);
            const boundDeleteTask = deleteTask.bind(null, roomId);

            return (
              <li key={task.id} className="rounded-md border border-black/10 dark:border-white/15 overflow-hidden">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setExpandedId(expanded ? null : task.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") setExpandedId(expanded ? null : task.id);
                  }}
                  className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-black/[0.03] dark:hover:bg-white/[0.05]"
                >
                  <input
                    type="checkbox"
                    checked={task.status === "done"}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => {
                      const next = e.target.checked ? "done" : "todo";
                      startTransition(() => setTaskStatus(roomId, task.id, next));
                    }}
                    className="h-4 w-4"
                  />
                  <span className={`flex-1 text-sm ${task.status === "done" ? "line-through text-black/40 dark:text-white/40" : ""}`}>
                    {task.title}
                  </span>
                  <span className="text-black/30 dark:text-white/30 text-xs">{expanded ? "▲" : "▼"}</span>
                </div>

                {expanded && (
                  <div className="px-4 pb-4 pt-1 border-t border-black/10 dark:border-white/15 space-y-3">
                    <form
                      action={(formData) => startTransition(() => boundUpdateDescription(formData))}
                      className="space-y-2"
                    >
                      <label className="block text-xs font-medium text-black/50 dark:text-white/50">詳細</label>
                      <textarea
                        name="description"
                        defaultValue={task.description ?? ""}
                        rows={3}
                        className="w-full rounded-md border border-black/15 px-3 py-2 text-sm outline-none focus:border-black/40 dark:border-white/20 dark:focus:border-white/50"
                      />
                      <button
                        type="submit"
                        className="rounded-md border border-black/20 dark:border-white/25 px-3 py-1.5 text-xs font-medium hover:bg-black/5 dark:hover:bg-white/10"
                      >
                        保存
                      </button>
                    </form>
                    <p className="text-xs text-black/40 dark:text-white/40">
                      作成者: {task.author_name ?? "不明"} ・ {new Date(task.created_at).toLocaleString("ja-JP")}
                    </p>
                    {canDelete && (
                      <form action={(formData) => startTransition(() => boundDeleteTask(formData))}>
                        <input type="hidden" name="taskId" value={task.id} />
                        <button type="submit" className="text-xs text-red-600 hover:underline dark:text-red-400">
                          削除する
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
