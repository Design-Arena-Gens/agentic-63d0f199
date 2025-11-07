import { CatalogAssistant } from "@/components/CatalogAssistant";
import { DailyTaskBoard } from "@/components/DailyTaskBoard";
import { VoiceAgent } from "@/components/VoiceAgent";

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-zinc-50">
      <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-8 px-6 py-12 sm:gap-10 sm:px-10 lg:px-16">
        <header className="rounded-3xl border border-white/5 bg-white/5 p-8 backdrop-blur-md shadow-lg shadow-indigo-500/10">
          <div className="flex flex-col gap-4">
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-indigo-400/50 bg-indigo-500/10 px-4 py-1 text-xs font-semibold uppercase tracking-wider text-indigo-200">
              Jarvis Operations Cloud
            </span>
            <h1 className="text-3xl font-semibold leading-tight text-zinc-50 sm:text-4xl">
              Voice-native AI chief of staff for catalog power sellers
            </h1>
            <p className="max-w-3xl text-base text-zinc-200 sm:text-lg">
              Run your day hands-free. Dictate tasks, transform raw product data
              into marketplace-optimised sheets, and orchestrate Amazon, Flipkart,
              Meesho, and Myntra listings in minutes.
            </p>
            <div className="flex flex-wrap gap-2 text-xs text-indigo-200">
              <span className="rounded-full border border-indigo-400/40 px-3 py-1">
                Voice orchestration
              </span>
              <span className="rounded-full border border-indigo-400/40 px-3 py-1">
                Catalog automation
              </span>
              <span className="rounded-full border border-indigo-400/40 px-3 py-1">
                Marketplace intelligence
              </span>
            </div>
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
          <VoiceAgent />
          <DailyTaskBoard />
        </div>

        <CatalogAssistant />

        <footer className="pt-6 text-center text-xs text-zinc-400">
          Built for omni-channel sellers. Enable microphone permission for the full
          Jarvis experience.
        </footer>
      </main>
    </div>
  );
}
