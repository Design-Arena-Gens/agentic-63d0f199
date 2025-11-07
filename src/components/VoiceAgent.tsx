"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";

type KnownMarketplace = "Amazon" | "Flipkart" | "Meesho" | "Myntra";

interface AgentResponse {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
}

const greetAgent = () =>
  `Hey, I'm ready to help with catalog listings, daily tasks, or anything else on your schedule. ` +
  `You can speak in English or Hindi.`;

const marketplaceAliases: { name: KnownMarketplace; pattern: RegExp }[] = [
  { name: "Amazon", pattern: /\bamazon\b/i },
  { name: "Flipkart", pattern: /\bflipkart\b/i },
  { name: "Meesho", pattern: /\bmeesho?\b/i },
  { name: "Myntra", pattern: /\bmyntra\b/i },
];

const createId = () => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2, 10);
};

async function fetchAgentReply(prompt: string): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 60_000);
  try {
    const response = await fetch("/api/agent", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ prompt }),
      signal: controller.signal,
    });
    if (!response.ok) {
      const reason = await response.text();
      throw new Error(reason || "Agent unavailable at the moment.");
    }
    const { reply } = (await response.json()) as { reply: string };
    return reply;
  } finally {
    clearTimeout(timeout);
  }
}

export function VoiceAgent() {
  const [messages, setMessages] = useState<AgentResponse[]>([
    {
      id: createId(),
      role: "assistant",
      content: greetAgent(),
      timestamp: Date.now(),
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const synthRef = useRef<SpeechSynthesis | null>(null);

  const { transcript, listening, supported, start, stop, reset, error } =
    useSpeechRecognition({
      continuous: false,
      interimResults: true,
      lang: "en-IN",
    });

  useEffect(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      synthRef.current = window.speechSynthesis;
    }
  }, []);

  useEffect(() => {
    if (transcript && !listening) {
      setInput(transcript);
    }
  }, [listening, transcript]);

  const speak = useCallback((text: string) => {
    if (!synthRef.current) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-IN";
    synthRef.current.speak(utterance);
  }, []);

  const pushMessage = useCallback((message: AgentResponse) => {
    setMessages((prev) => [...prev, message]);
  }, []);

  const acknowledge = useCallback(
    (text: string) => {
      const assistantMessage: AgentResponse = {
        id: createId(),
        role: "assistant",
        content: text,
        timestamp: Date.now(),
      };
      pushMessage(assistantMessage);
      if (autoSpeak) speak(text);
    },
    [autoSpeak, pushMessage, speak],
  );

  const handleLocalCommand = useCallback(
    (prompt: string) => {
      const normalized = prompt.trim();
      const lower = normalized.toLowerCase();

      if (lower.startsWith("add task") || lower.startsWith("create task")) {
        const payload = normalized.replace(/^(add|create)\s+task[:\s-]*/i, "");
        const priority =
          /high|urgent|critical/i.test(payload)
            ? "high"
            : /medium|normal/i.test(payload)
              ? "medium"
              : /low|later/i.test(payload)
                ? "low"
                : undefined;
        const platforms = marketplaceAliases
          .filter(({ pattern }) => pattern.test(payload))
          .map(({ name }) => name);

        const cleanTitle = payload
          .replace(/for\s+(amazon|flipkart|meesho?|myntra)/gi, "")
          .replace(/\b(high|medium|low|urgent|critical|normal|later)\b/gi, "")
          .trim();

        window.dispatchEvent(
          new CustomEvent("jarvis:add-task", {
            detail: {
              title: cleanTitle || "Untitled mission",
              priority,
              platforms,
            },
          }),
        );

        acknowledge(
          `Mission logged${platforms.length ? ` for ${platforms.join(", ")}` : ""}. ` +
            "You can view or update it in the command center.",
        );
        return true;
      }

      if (
        /switch|generate|prepare|show/.test(lower) &&
        /catalog|sheet|listing/.test(lower)
      ) {
        const target = marketplaceAliases.find(({ pattern }) =>
          pattern.test(lower),
        );
        if (target) {
          window.dispatchEvent(
            new CustomEvent("jarvis:select-marketplace", {
              detail: { marketplace: target.name },
            }),
          );
          acknowledge(
            `Deploying ${target.name} template view. Drop the sheet when ready.`,
          );
          return true;
        }
      }

      return false;
    },
    [acknowledge],
  );

  const handleSend = useCallback(
    async (value?: string) => {
      const prompt = (value ?? input).trim();
      if (!prompt) return;
      setInput("");
      setLoading(true);
      reset();

      const userMessage: AgentResponse = {
        id: createId(),
        role: "user",
        content: prompt,
        timestamp: Date.now(),
      };
      pushMessage(userMessage);

      if (handleLocalCommand(prompt)) {
        setLoading(false);
        return;
      }

      try {
        const response = await fetchAgentReply(prompt);
        const assistantMessage: AgentResponse = {
          id: createId(),
          role: "assistant",
          content: response,
          timestamp: Date.now(),
        };
        pushMessage(assistantMessage);
        if (autoSpeak) {
          speak(response);
        }
      } catch (err) {
        pushMessage({
          id: createId(),
          role: "assistant",
          content:
            err instanceof Error
              ? `I ran into a problem: ${err.message}`
              : "I ran into a problem. Let's try again in a moment.",
          timestamp: Date.now(),
        });
      } finally {
        setLoading(false);
      }
    },
    [autoSpeak, handleLocalCommand, input, pushMessage, reset, speak],
  );

  const canUseVoice = supported && !error;

  const micLabel = useMemo(() => {
    if (!canUseVoice) return "Voice input unavailable";
    if (listening) return "Listening…";
    return "Tap to speak";
  }, [canUseVoice, listening]);

  return (
    <section className="flex w-full flex-col gap-4 rounded-3xl border border-zinc-200 bg-white/90 p-6 shadow-sm backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/60">
      <header className="flex flex-col gap-2 pb-2">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
              Jarvis Voice Concierge
            </p>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Voice-first assistant for catalog operations and daily support.
            </p>
          </div>
          <label className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-300">
            <input
              type="checkbox"
              checked={autoSpeak}
              onChange={(event) => setAutoSpeak(event.target.checked)}
            />
            Speak responses
          </label>
        </div>
        {!canUseVoice && (
          <p className="text-xs text-amber-600 dark:text-amber-400">
            Your browser does not expose the Web Speech API. You can still type
            commands.
          </p>
        )}
        {error && (
          <p className="text-xs text-rose-600 dark:text-rose-400">
            Voice error: {error}
          </p>
        )}
      </header>

      <div className="flex h-[320px] flex-col gap-3 overflow-y-auto rounded-2xl bg-zinc-50/70 p-4 dark:bg-zinc-800/60">
        {messages.map((message) => (
        <div
          key={message.id}
            className={`flex flex-col gap-1 rounded-2xl px-4 py-3 ${
              message.role === "assistant"
                ? "self-start bg-white/90 text-zinc-900 shadow-sm dark:bg-zinc-900/90 dark:text-zinc-100"
                : "self-end bg-indigo-600 text-white"
            }`}
          >
            <span className="text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
              {message.role === "assistant" ? "Jarvis" : "You"}
            </span>
            <p className="whitespace-pre-wrap text-sm leading-relaxed">
              {message.content}
            </p>
          </div>
        ))}
        {loading && (
          <div className="self-start rounded-2xl bg-white/80 px-4 py-3 text-sm text-zinc-600 shadow-sm dark:bg-zinc-900/70 dark:text-zinc-300">
            Thinking…
          </div>
        )}
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white/80 p-4 dark:border-zinc-700 dark:bg-zinc-900/60">
        <textarea
          placeholder="Ask Jarvis to analyse sales trends, generate listings, or organise your day."
          className="min-h-[80px] resize-y rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 dark:border-zinc-700 dark:bg-zinc-950/70 dark:text-zinc-100"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
              event.preventDefault();
              void handleSend();
            }
          }}
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!canUseVoice || loading}
              onClick={() => {
                if (listening) {
                  stop();
                } else {
                  start();
                }
              }}
              className={`flex items-center gap-2 rounded-full border px-4 py-2 text-sm shadow-sm transition ${
                listening
                  ? "border-rose-500 bg-rose-500 text-white"
                  : "border-zinc-200 bg-white text-zinc-700 hover:border-indigo-400 hover:text-indigo-700 dark:border-zinc-600 dark:bg-zinc-950/60 dark:text-zinc-200 dark:hover:border-indigo-400 dark:hover:text-indigo-300"
              }`}
            >
              <span className="relative flex h-2 w-2">
                <span
                  className={`absolute inline-flex h-full w-full rounded-full opacity-75 transition ${
                    listening ? "animate-ping bg-white" : "bg-zinc-400"
                  }`}
                />
                <span
                  className={`relative inline-flex h-2 w-2 rounded-full ${
                    listening ? "bg-white" : "bg-zinc-400"
                  }`}
                />
              </span>
              {micLabel}
            </button>
            {transcript && (
              <button
                type="button"
                onClick={() => reset()}
                className="rounded-full border border-zinc-200 px-3 py-2 text-xs text-zinc-500 hover:border-zinc-400 hover:text-zinc-700 dark:border-zinc-600 dark:text-zinc-300 dark:hover:border-zinc-500"
              >
                Clear transcript
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => void handleSend()}
            disabled={loading || !input.trim()}
            className="inline-flex items-center gap-2 rounded-full bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-indigo-300"
          >
            {loading ? "Working…" : "Send"}
          </button>
        </div>
      </div>
    </section>
  );
}
