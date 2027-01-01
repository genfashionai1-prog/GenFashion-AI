import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Bookmark, ErrorNote, Field, LabPageHead, LabShell, Pending, Swatches, useLabCopy } from "@/components/lab/LabShell";
import { labStore, type LabStyleProfile } from "@/lib/lab-store";
import { resolveLabLang } from "@/lib/lab-i18n";

export default function LabAnalyzer() {
  const { t, language, rtl } = useLabCopy();
  const [notes, setNotes] = useState("");
  const [colors, setColors] = useState<string[]>([]);
  const [undertone, setUndertone] = useState(t.analyzer.undertones[2]);
  const [silhouette, setSilhouette] = useState(t.analyzer.silhouettes[1]);
  const [lifestyle, setLifestyle] = useState(t.analyzer.lifestyles[0]);
  const [result, setResult] = useState<LabStyleProfile | null>(() => labStore.getProfile());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [saved, setSaved] = useState(false);
  const arrow = rtl ? "rotate-180" : "";

  function toggleColor(value: string) {
    setColors((prev) => (prev.includes(value) ? prev.filter((c) => c !== value) : prev.length >= 6 ? prev : [...prev, value]));
  }

  async function submit(event?: React.FormEvent) {
    event?.preventDefault();
    if (notes.trim().length < 2 || loading) return;
    setLoading(true);
    setError(false);
    setSaved(false);
    try {
      const response = await fetch("/api/lab/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          styleNotes: notes.trim(),
          colors,
          undertone,
          silhouette,
          lifestyle,
          language: resolveLabLang(language),
        }),
      });
      if (!response.ok) throw new Error("request failed");
      const data = await response.json();
      setResult({
        archetype: data.archetype,
        summary: data.summary,
        traits: data.traits || [],
        palette: data.palette || [],
        strengths: data.strengths || [],
        watchouts: data.watchouts || [],
        tips: data.tips || [],
        updatedAt: Date.now(),
      });
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  function save() {
    if (!result) return;
    labStore.saveProfile({
      archetype: result.archetype,
      summary: result.summary,
      traits: result.traits,
      palette: result.palette,
      strengths: result.strengths,
      watchouts: result.watchouts,
      tips: result.tips,
    });
    setSaved(true);
  }

  return (
    <LabShell active="analyzer">
      <LabPageHead kicker={t.analyzer.kicker} title={t.analyzer.title} lead={t.analyzer.lead} />

      <div className="mt-10 grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <form onSubmit={submit} className="lab-panel h-fit space-y-5 p-6">
          <Field label={t.analyzer.notes}>
            <textarea
              className="lab-input min-h-[6rem] resize-y"
              required
              minLength={2}
              maxLength={600}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t.analyzer.notesPlaceholder}
            />
          </Field>

          <Field label={t.analyzer.colors}>
            <div className="flex flex-wrap gap-2">
              {t.analyzer.colorOptions.map((option) => (
                <button
                  key={option}
                  type="button"
                  className="lab-chip"
                  data-active={colors.includes(option)}
                  aria-pressed={colors.includes(option)}
                  onClick={() => toggleColor(option)}
                >
                  {option}
                </button>
              ))}
            </div>
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label={t.analyzer.undertone}>
              <select className="lab-input" value={undertone} onChange={(e) => setUndertone(e.target.value)}>
                {t.analyzer.undertones.map((u) => <option key={u}>{u}</option>)}
              </select>
            </Field>
            <Field label={t.analyzer.silhouette}>
              <select className="lab-input" value={silhouette} onChange={(e) => setSilhouette(e.target.value)}>
                {t.analyzer.silhouettes.map((s) => <option key={s}>{s}</option>)}
              </select>
            </Field>
          </div>

          <Field label={t.analyzer.lifestyle}>
            <select className="lab-input" value={lifestyle} onChange={(e) => setLifestyle(e.target.value)}>
              {t.analyzer.lifestyles.map((l) => <option key={l}>{l}</option>)}
            </select>
          </Field>

          <button type="submit" disabled={loading || notes.trim().length < 2} className="lab-btn lab-btn-primary w-full">
            {loading ? t.analyzer.loading : t.analyzer.submit}
            {!loading && <ArrowRight className={"h-4 w-4 " + arrow} />}
          </button>
        </form>

        <div className="space-y-5">
          {error && <ErrorNote message={t.common.error} retryLabel={t.common.retry} onRetry={() => void submit()} />}
          {loading && <Pending label={t.analyzer.loading} />}

          {!loading && !result && !error && (
            <div className="lab-panel grid min-h-[22rem] place-items-center p-8 text-center">
              <div className="max-w-sm">
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border lab-hairline bg-[var(--lab-chip)]">
                  <span className="lab-mono text-lg lab-accent">DNA</span>
                </div>
                <p className="mt-5 font-semibold">{t.analyzer.emptyTitle}</p>
                <p className="lab-muted mt-2 text-sm leading-6">{t.analyzer.emptyText}</p>
              </div>
            </div>
          )}

          {!loading && result && (
            <article className="lab-panel overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b lab-hairline px-6 py-4">
                <p className="lab-kicker">{t.analyzer.resultKicker}</p>
                <span className="lab-mono text-[10px] uppercase tracking-[0.16em] lab-muted">
                  {t.analyzer.updated}: {new Date(result.updatedAt).toLocaleDateString()}
                </span>
              </div>
              <div className="p-6">
                <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{result.archetype}</h2>
                <p className="lab-muted mt-2 leading-7">{result.summary}</p>

                {result.traits.length > 0 && (
                  <div className="mt-6">
                    <p className="lab-mono mb-3 text-[10px] uppercase tracking-[0.2em] lab-muted">{t.analyzer.traits}</p>
                    <div className="space-y-3">
                      {result.traits.map((trait) => (
                        <div key={trait.label}>
                          <div className="flex items-center justify-between text-sm">
                            <span className="font-semibold">{trait.label}</span>
                            <span className="lab-mono text-xs lab-muted">{trait.score}</span>
                          </div>
                          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--lab-panel-2)]">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[var(--lab-accent)] to-[var(--lab-accent-2)]"
                              style={{ width: `${Math.max(4, Math.min(100, trait.score))}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {result.palette.length > 0 && (
                  <div className="mt-6">
                    <p className="lab-mono mb-2 text-[10px] uppercase tracking-[0.2em] lab-muted">{t.common.palette}</p>
                    <Swatches palette={result.palette} />
                  </div>
                )}

                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                  {result.strengths.length > 0 && (
                    <div>
                      <p className="lab-mono mb-2 text-[10px] uppercase tracking-[0.2em] lab-muted">{t.analyzer.strengths}</p>
                      <ul className="space-y-2">
                        {result.strengths.map((item, i) => (
                          <li key={i} className="flex items-start gap-2.5 text-sm leading-6">
                            <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {result.watchouts.length > 0 && (
                    <div>
                      <p className="lab-mono mb-2 text-[10px] uppercase tracking-[0.2em] lab-muted">{t.analyzer.watchouts}</p>
                      <ul className="space-y-2">
                        {result.watchouts.map((item, i) => (
                          <li key={i} className="flex items-start gap-2.5 text-sm leading-6">
                            <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {result.tips.length > 0 && (
                  <div className="mt-6">
                    <p className="lab-mono mb-2 text-[10px] uppercase tracking-[0.2em] lab-muted">{t.common.tips}</p>
                    <ul className="space-y-2">
                      {result.tips.map((tip, i) => (
                        <li key={i} className="flex items-start gap-3 text-sm leading-6">
                          <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--lab-accent)]" />
                          {tip}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="mt-7 flex flex-wrap items-center gap-3 border-t lab-hairline pt-5">
                  <button type="button" onClick={save} disabled={saved} className={"lab-btn " + (saved ? "lab-btn-ghost" : "lab-btn-primary")}>
                    <Bookmark className="h-4 w-4" />
                    {saved ? t.analyzer.savedProfile : t.analyzer.saveProfile}
                  </button>
                </div>
              </div>
            </article>
          )}
        </div>
      </div>
    </LabShell>
  );
}
