"use client";

import { useEffect, useMemo, useState } from "react";

type Priority = "low" | "medium" | "high";

interface Task {
  id: string;
  title: string;
  platform: string[];
  notes?: string;
  priority: Priority;
  dueDate?: string;
  completed: boolean;
}

interface TaskEventDetail {
  title: string;
  notes?: string;
  priority?: Priority;
  platforms?: string[];
  dueDate?: string;
}

const storageKey = "jarvis.tasks";

const platformOptions = ["Amazon", "Flipkart", "Meesho", "Myntra", "Other"];

const createId = () => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2, 10);
};

function loadTasks(): Task[] {
  if (typeof window === "undefined") return [];
  try {
    const saved = window.localStorage.getItem(storageKey);
    return saved ? (JSON.parse(saved) as Task[]) : [];
  } catch {
    return [];
  }
}

function persistTasks(tasks: Task[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(storageKey, JSON.stringify(tasks));
}

export function DailyTaskBoard() {
  const [tasks, setTasks] = useState<Task[]>(() => loadTasks());
  const [filter, setFilter] = useState<Priority | "all">("all");
  const [newTask, setNewTask] = useState({
    title: "",
    notes: "",
    platform: [] as string[],
    priority: "medium" as Priority,
    dueDate: "",
  });

  useEffect(() => {
    persistTasks(tasks);
  }, [tasks]);
  useEffect(() => {
    const handler = (event: Event) => {
      const custom = event as CustomEvent<TaskEventDetail>;
      if (!custom.detail?.title) return;
      const detail = custom.detail;
      setTasks((prev) => [
        {
          id: createId(),
          title: detail.title,
          notes: detail.notes,
          platform: detail.platforms && detail.platforms.length
            ? detail.platforms
            : ["General"],
          priority: detail.priority ?? "medium",
          dueDate: detail.dueDate,
          completed: false,
        },
        ...prev,
      ]);
    };
    window.addEventListener("jarvis:add-task", handler as EventListener);
    return () => {
      window.removeEventListener("jarvis:add-task", handler as EventListener);
    };
  }, []);

  const filteredTasks = useMemo(() => {
    if (filter === "all") return tasks;
    return tasks.filter((task) => task.priority === filter);
  }, [filter, tasks]);

  const overdueIds = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const ms = today.getTime();
    return tasks
      .filter(
        (task) =>
          Boolean(task.dueDate) &&
          !task.completed &&
          Date.parse(task.dueDate as string) < ms,
      )
      .map((task) => task.id);
  }, [tasks]);

  const overdue = (task: Task) => overdueIds.includes(task.id);

  const togglePlatform = (value: string) => {
    setNewTask((prev) => {
      const exists = prev.platform.includes(value);
      return {
        ...prev,
        platform: exists
          ? prev.platform.filter((item) => item !== value)
          : [...prev.platform, value],
      };
    });
  };

  const addTask = () => {
    if (!newTask.title.trim()) return;
    const task: Task = {
      id: createId(),
      title: newTask.title.trim(),
      notes: newTask.notes.trim() || undefined,
      platform: newTask.platform.length ? newTask.platform : ["General"],
      priority: newTask.priority,
      dueDate: newTask.dueDate || undefined,
      completed: false,
    };
    setTasks((prev) => [task, ...prev]);
    setNewTask({
      title: "",
      notes: "",
      platform: [],
      priority: "medium",
      dueDate: "",
    });
  };

  const toggleComplete = (id: string) => {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === id ? { ...task, completed: !task.completed } : task,
      ),
    );
  };

  const removeTask = (id: string) => {
    setTasks((prev) => prev.filter((task) => task.id !== id));
  };

  return (
    <section className="flex w-full flex-col gap-4 rounded-3xl border border-zinc-200 bg-white/95 p-6 shadow-sm backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/60">
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              Daily Command Center
            </h2>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Plan product launches, manage follow-ups, and track operation
              rituals.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="rounded-full bg-emerald-500/10 px-3 py-1 font-medium text-emerald-600 dark:text-emerald-300">
              {tasks.filter((task) => !task.completed).length} open
            </span>
            <span className="rounded-full bg-indigo-500/10 px-3 py-1 font-medium text-indigo-600 dark:text-indigo-300">
              {tasks.filter((task) => task.completed).length} done
            </span>
          </div>
        </div>
      </header>

      <div className="grid gap-3 rounded-2xl border border-dashed border-zinc-300 bg-zinc-50/70 p-4 dark:border-zinc-700 dark:bg-zinc-950/40">
        <input
          placeholder="Add a mission – e.g. 'Create festive campaign listing for Amazon & Flipkart'"
          className="rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 dark:border-zinc-700 dark:bg-zinc-900/70 dark:text-zinc-100"
          value={newTask.title}
          onChange={(event) =>
            setNewTask((prev) => ({ ...prev, title: event.target.value }))
          }
        />
        <textarea
          placeholder="Quick notes or bullet points for Jarvis to remember"
          className="min-h-[70px] rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 dark:border-zinc-700 dark:bg-zinc-900/70 dark:text-zinc-100"
          value={newTask.notes}
          onChange={(event) =>
            setNewTask((prev) => ({ ...prev, notes: event.target.value }))
          }
        />
        <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
          <div className="rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-700 dark:bg-zinc-900/70">
            <p className="mb-2 font-semibold text-zinc-600 dark:text-zinc-300">
              Platforms
            </p>
            <div className="flex flex-wrap gap-2">
              {platformOptions.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => togglePlatform(option)}
                  className={`rounded-full px-3 py-1 font-medium transition ${
                    newTask.platform.includes(option)
                      ? "bg-indigo-600 text-white"
                      : "bg-zinc-100 text-zinc-600 hover:bg-indigo-100 hover:text-indigo-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-indigo-500/20 dark:hover:text-indigo-300"
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-700 dark:bg-zinc-900/70">
            <p className="mb-2 font-semibold text-zinc-600 dark:text-zinc-300">
              Priority
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(["low", "medium", "high"] as Priority[]).map((priority) => (
                <button
                  key={priority}
                  type="button"
                  onClick={() =>
                    setNewTask((prev) => ({ ...prev, priority }))
                  }
                  className={`rounded-full px-3 py-1 font-semibold capitalize transition ${
                    newTask.priority === priority
                      ? priority === "high"
                        ? "bg-rose-500 text-white"
                        : priority === "medium"
                          ? "bg-amber-500 text-white"
                          : "bg-emerald-500 text-white"
                      : "bg-zinc-100 text-zinc-600 hover:bg-indigo-100 hover:text-indigo-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-indigo-500/20 dark:hover:text-indigo-300"
                  }`}
                >
                  {priority}
                </button>
              ))}
            </div>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-700 dark:bg-zinc-900/70">
            <p className="mb-2 font-semibold text-zinc-600 dark:text-zinc-300">
              Due date
            </p>
            <input
              type="date"
              className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-zinc-600 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 dark:border-zinc-600 dark:bg-zinc-950/60 dark:text-zinc-200"
              value={newTask.dueDate}
              onChange={(event) =>
                setNewTask((prev) => ({ ...prev, dueDate: event.target.value }))
              }
            />
          </div>
        </div>
        <button
          type="button"
          onClick={addTask}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-purple-500 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-500/50 transition hover:from-indigo-600 hover:via-violet-600 hover:to-purple-600 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Add to Jarvis mission board
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={`rounded-full px-3 py-1 ${
              filter === "all"
                ? "bg-indigo-600 text-white"
                : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
            }`}
          >
            All
          </button>
          {(["high", "medium", "low"] as Priority[]).map((priority) => (
            <button
              key={priority}
              type="button"
              onClick={() => setFilter(priority)}
              className={`rounded-full px-3 py-1 capitalize ${
                filter === priority
                  ? "bg-indigo-600 text-white"
                  : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
              }`}
            >
              {priority}
            </button>
          ))}
        </div>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Jarvis syncs this board to your browser storage for instant recall.
        </p>
      </div>

      <ul className="grid gap-3">
        {filteredTasks.map((task) => (
          <li
            key={task.id}
            className={`group flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-4 transition hover:border-indigo-300 hover:shadow-md dark:border-zinc-700 dark:bg-zinc-900/80 dark:hover:border-indigo-500/40 ${
              task.completed ? "opacity-70" : ""
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => toggleComplete(task.id)}
                  className={`flex h-6 w-6 items-center justify-center rounded-full border text-xs font-bold ${
                    task.completed
                      ? "border-emerald-600 bg-emerald-500 text-white"
                      : "border-zinc-300 text-zinc-400 hover:border-indigo-400 hover:text-indigo-500 dark:border-zinc-600 dark:text-zinc-500"
                  }`}
                >
                  {task.completed ? "✓" : ""}
                </button>
                <div>
                  <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-100">
                    {task.title}
                  </p>
                  {task.notes && (
                    <p className="text-xs text-zinc-500 dark:text-zinc-300">
                      {task.notes}
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => removeTask(task.id)}
                className="hidden rounded-full border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-500 transition hover:bg-rose-500 hover:text-white group-hover:flex dark:border-rose-500/40 dark:text-rose-400"
              >
                Remove
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
              <span className="rounded-full bg-zinc-100 px-3 py-1 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                {task.priority.toUpperCase()}
              </span>
              {task.platform.map((platform) => (
                <span
                  key={platform}
                  className="rounded-full bg-indigo-500/10 px-3 py-1 font-medium text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300"
                >
                  {platform}
                </span>
              ))}
              {task.dueDate && (
                <span
                  className={`rounded-full px-3 py-1 ${
                    overdue(task)
                      ? "bg-rose-500/10 text-rose-600 dark:text-rose-300"
                      : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                  }`}
                >
                  Due {new Date(task.dueDate).toLocaleDateString()}
                </span>
              )}
            </div>
          </li>
        ))}
        {!filteredTasks.length && (
          <li className="rounded-2xl border border-dashed border-zinc-200 bg-zinc-50/60 p-6 text-center text-sm text-zinc-500 dark:border-zinc-700 dark:bg-zinc-950/40 dark:text-zinc-400">
            Nothing to show. Add a mission for Jarvis using the panel above.
          </li>
        )}
      </ul>
    </section>
  );
}
