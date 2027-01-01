import { useRef, useState } from "react";
import { Link } from "wouter";
import { LabPageHead, LabShell, SendHorizonal, useLabCopy } from "@/components/lab/LabShell";
import { labStore, profileSummary } from "@/lib/lab-store";
import { resolveLabLang } from "@/lib/lab-i18n";

type ChatMessage = { role: "user" | "assistant"; content: string };

export default function LabAdvisor() {
  const { t, language } = useLabCopy();
  const profile = profileSummary(labStore.getProfile());
  const [messages, setMessages] = useState<ChatMessage[]>(() => [{ role: "assistant", content: t.advisor.greeting }]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  async function send(text?: string) {
    const message = (text ?? input).trim();
    if (!message || loading) return;
    setError(false);
    setInput("");
    setSuggestions([]);
    const nextHistory = [...messages, { role: "user" as const, content: message }];
    setMessages(nextHistory);
    setLoading(true);
    window.setTimeout(() => endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" }), 30);
    try {
      const response = await fetch("/api/lab/advisor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          history: nextHistory.filter((m) => m.content !== t.advisor.greeting).slice(-10),
          profile,
          language: resolveLabLang(language),
        }),
      });
      if (!response.ok) throw new Error("request failed");
      const data = await response.json();
      setMessages((prev) => [...prev, { role: "assistant", content: typeof data.reply === "string" ? data.reply : t.advisor.error }]);
      setSuggestions(Array.isArray(data.suggestions) ? data.suggestions.filter((s: unknown) => typeof s === "string").slice(0, 3) : []);
    } catch {
      setError(true);
      setMessages((prev) => [...prev, { role: "assistant", content: t.advisor.error }]);
    } finally {
      setLoading(false);
      window.setTimeout(() => endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" }), 30);
    }
  }

  function clear() {
    setMessages([{ role: "assistant", content: t.advisor.greeting }]);
    setSuggestions([]);
    setError(false);
  }

  return (
    <LabShell active="advisor">
      <LabPageHead kicker={t.advisor.kicker} title={t.advisor.title} lead={t.advisor.lead} />

      <div className="mt-10 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="lab-panel flex min-h-[30rem] flex-col overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b lab-hairline px-6 py-4">
            <span className={"lab-mono inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] " + (profile ? "lab-accent" : "lab-muted")}>
              <span aria-hidden="true" className={"h-1.5 w-1.5 rounded-full " + (profile ? "bg-[var(--lab-accent)]" : "bg-[var(--lab-muted)]")} />
              {profile ? t.advisor.profileOn : t.advisor.profileOff}
            </span>
            <button type="button" onClick={clear} className="lab-mono text-[10px] uppercase tracking-[0.18em] lab-muted transition hover:text-[var(--lab-text)]">
              {t.advisor.clear}
            </button>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-5 sm:p-6" aria-live="polite">
            {messages.map((message, index) => (
              <div key={index} className={"flex " + (message.role === "user" ? "justify-end" : "justify-start")}>
                <div
                  className={
                    "max-w-[88%] whitespace-pre-line rounded-2xl px-4 py-3 text-sm leading-7 " +
                    (message.role === "user"
                      ? "bg-gradient-to-br from-[var(--lab-accent)] to-[var(--lab-accent-2)] text-white"
                      : "border lab-hairline bg-[var(--lab-panel-2)]")
                  }
                >
                  {message.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="lab-mono rounded-2xl border lab-hairline bg-[var(--lab-panel-2)] px-4 py-3 text-xs lab-muted">{t.advisor.thinking}</div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {(suggestions.length > 0 || error) && (
            <div className="border-t lab-hairline px-5 py-3 sm:px-6">
              {error && <p role="alert" className="mb-2 text-xs text-red-400">{t.advisor.error}</p>}
              {suggestions.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="lab-mono text-[10px] uppercase tracking-[0.16em] lab-muted">{t.advisor.suggestionsLabel}</span>
                  {suggestions.map((suggestion) => (
                    <button key={suggestion} type="button" className="lab-chip" onClick={() => void send(suggestion)}>
                      {suggestion}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <form
            onSubmit={(e) => { e.preventDefault(); void send(); }}
            className="flex items-end gap-2 border-t lab-hairline p-4"
          >
            <label className="sr-only" htmlFor="lab-advisor-input">{t.advisor.placeholder}</label>
            <textarea
              id="lab-advisor-input"
              className="lab-input min-h-[2.9rem] flex-1 resize-none py-2.5"
              rows={1}
              maxLength={800}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void send();
                }
              }}
              placeholder={t.advisor.placeholder}
            />
            <button type="submit" disabled={loading || !input.trim()} aria-label={t.common.send} className="lab-btn lab-btn-primary !px-3.5">
              <SendHorizonal className="h-4 w-4 rtl:rotate-180" />
            </button>
          </form>
        </section>

        <aside className="space-y-5">
          <section className="lab-panel p-6">
            <p className="lab-kicker">{t.advisor.kicker}</p>
            <p className="lab-muted mt-3 text-sm leading-7">{t.advisor.lead}</p>
          </section>
          <section className="lab-panel-flat p-5">
            <p className="lab-mono text-[10px] uppercase tracking-[0.2em] lab-muted">{t.me.profileKicker}</p>
            {profile ? (
              <p className="mt-3 text-sm leading-6">{profile.split("|")[0].replace("Archetype:", t.me.archetypeLabel + ":").trim()}</p>
            ) : (
              <>
                <p className="lab-muted mt-3 text-sm leading-6">{t.me.noProfileText}</p>
                <Link href="/lab/analyzer" className="lab-btn lab-btn-ghost mt-4 w-full">{t.me.createProfile}</Link>
              </>
            )}
          </section>
        </aside>
      </div>
    </LabShell>
  );
}
