import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "wouter";
import { ArrowRight, Check, Copy, Loader2, Sparkles, X } from "lucide-react";
import { Bookmark, ErrorNote, Field, LabPageHead, LabShell, Pending, Swatches, useLabCopy } from "@/components/lab/LabShell";
import { labStore, profileSummary, type LabPalette, type LabPiece } from "@/lib/lab-store";
import { resolveLabLang } from "@/lib/lab-i18n";

type StylingResult = {
  title: string;
  concept: string;
  palette: LabPalette[];
  pieces: LabPiece[];
  tips: string[];
  imagePrompt: string;
};

type RefineRequest = { refine?: string; current?: string };

const HEX_RE = /^#?[0-9a-f]{6}$/i;

function toCssColor(value?: string): string | null {
  if (!value) return null;
  const raw = value.trim().split(/\s+/)[0];
  if (!HEX_RE.test(raw)) return null;
  return raw.startsWith("#") ? raw : `#${raw}`;
}

function parseColors(input: string): string[] {
  return input.split(/[,\n]/).map((c) => c.trim()).filter(Boolean).slice(0, 8);
}

function normalizeResult(data: any): StylingResult {
  return {
    title: typeof data?.title === "string" ? data.title : "",
    concept: typeof data?.concept === "string" ? data.concept : "",
    palette: Array.isArray(data?.palette) ? data.palette : [],
    pieces: Array.isArray(data?.pieces) ? data.pieces : [],
    tips: Array.isArray(data?.tips) ? data.tips : [],
    imagePrompt: typeof data?.imagePrompt === "string" ? data.imagePrompt : "",
  };
}

export default function LabStyling() {
  const { t, language, rtl } = useLabCopy();
  const profile = useMemo(() => labStore.getProfile(), []);
  const [occasion, setOccasion] = useState("");
  const [vibe, setVibe] = useState(t.styling.vibes[0]);
  const [season, setSeason] = useState(t.styling.seasons[0]);
  const [colors, setColors] = useState("");
  const [notes, setNotes] = useState("");
  const [result, setResult] = useState<StylingResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [refining, setRefining] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [error, setError] = useState(false);
  const [saved, setSaved] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const lastRequest = useRef<RefineRequest>({});
  const controller = useRef<AbortController | null>(null);
  const arrow = rtl ? "rotate-180" : "";
  const busy = loading || refining;
  const colorTokens = useMemo(() => parseColors(colors), [colors]);

  useEffect(() => () => controller.current?.abort(), []);

  useEffect(() => {
    if (!loading) {
      setLoadingStep(0);
      return;
    }
    const id = window.setInterval(() => {
      setLoadingStep((step) => (step + 1) % t.styling.loadingSteps.length);
    }, 2200);
    return () => window.clearInterval(id);
  }, [loading, t.styling.loadingSteps.length]);

  function currentSummary(): string {
    if (!result) return "";
    return [
      result.title,
      result.concept,
      result.pieces.map((p) => `${p.slot}: ${p.item}${p.detail ? " (" + p.detail + ")" : ""}`).join("; "),
      result.palette.map((c) => `${c.name} ${c.hex}`).join(", "),
    ].filter(Boolean).join(" | ").slice(0, 1200);
  }

  async function request(extra: RefineRequest = {}) {
    if (busy) return;
    const trimmedOccasion = occasion.trim();
    if (trimmedOccasion.length < 2) return;
    const isRefine = Boolean(extra.refine);
    lastRequest.current = extra;
    setError(false);
    if (isRefine) {
      setRefining(true);
    } else {
      setLoading(true);
      setResult(null);
      setSaved(false);
      setCopiedPrompt(false);
    }

    controller.current?.abort();
    const abort = new AbortController();
    controller.current = abort;
    const timer = window.setTimeout(() => abort.abort(), 45000);

    try {
      const wardrobe = labStore
        .getWardrobe()
        .map((item) => `${item.name} (${item.category}${item.color && item.color !== "—" ? ", " + item.color : ""})`)
        .join("; ")
        .slice(0, 800);
      const response = await fetch("/api/lab/styling", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: abort.signal,
        body: JSON.stringify({
          occasion: trimmedOccasion,
          vibe,
          season,
          colors: parseColors(colors),
          notes: notes.trim(),
          profile: profileSummary(profile),
          wardrobe,
          refine: extra.refine?.trim() || "",
          current: extra.current?.trim() || "",
          language: resolveLabLang(language),
        }),
      });
      if (!response.ok) throw new Error("request failed");
      setResult(normalizeResult(await response.json()));
      setSaved(false);
      setCopiedPrompt(false);
    } catch {
      setError(true);
    } finally {
      window.clearTimeout(timer);
      if (controller.current === abort) controller.current = null;
      setLoading(false);
      setRefining(false);
    }
  }

  function submit(event?: React.FormEvent) {
    event?.preventDefault();
    void request({});
  }

  function removeColor(token: string) {
    setColors(colorTokens.filter((c) => c !== token).join(", "));
  }

  function save() {
    if (!result) return;
    labStore.addLook({
      title: result.title,
      concept: result.concept,
      palette: result.palette,
      pieces: result.pieces,
      tips: result.tips,
    });
    setSaved(true);
  }

  async function copyPrompt() {
    if (!result?.imagePrompt) return;
    try {
      await navigator.clipboard.writeText(result.imagePrompt);
      setCopiedPrompt(true);
      window.setTimeout(() => setCopiedPrompt(false), 1600);
    } catch {
      /* clipboard may be blocked */
    }
  }

  const generateHref = result
    ? `/generate?prompt=${encodeURIComponent(result.imagePrompt || result.title)}`
    : "/generate";

  return (
    <LabShell active="styling">
      <LabPageHead kicker={t.styling.kicker} title={t.styling.title} lead={t.styling.lead} />

      <div className="mt-10 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <form onSubmit={submit} className="lab-panel h-fit space-y-5 p-6">
          <Field label={t.styling.occasion}>
            <input
              className="lab-input"
              required
              minLength={2}
              maxLength={80}
              value={occasion}
              onChange={(e) => setOccasion(e.target.value)}
              placeholder={t.styling.occasionPlaceholder}
            />
          </Field>

          <div>
            <p className="lab-mono text-[11px] uppercase tracking-[0.18em] lab-muted">{t.styling.ideasTitle}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {t.styling.ideas.map((idea) => (
                <button
                  key={idea}
                  type="button"
                  className="lab-chip"
                  data-active={occasion.trim() === idea}
                  aria-pressed={occasion.trim() === idea}
                  onClick={() => setOccasion(idea)}
                >
                  {idea}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2" role="group" aria-label={t.styling.vibe}>
            <span className="lab-mono block text-[11px] uppercase tracking-[0.18em] lab-muted">{t.styling.vibe}</span>
            <div className="flex flex-wrap gap-2">
              {t.styling.vibes.map((v) => (
                <button key={v} type="button" className="lab-chip" data-active={vibe === v} aria-pressed={vibe === v} onClick={() => setVibe(v)}>
                  {v}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2" role="group" aria-label={t.styling.season}>
            <span className="lab-mono block text-[11px] uppercase tracking-[0.18em] lab-muted">{t.styling.season}</span>
            <div className="flex flex-wrap gap-2">
              {t.styling.seasons.map((s) => (
                <button key={s} type="button" className="lab-chip" data-active={season === s} aria-pressed={season === s} onClick={() => setSeason(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>

          <Field label={t.styling.colors}>
            <input
              className="lab-input"
              maxLength={160}
              value={colors}
              onChange={(e) => setColors(e.target.value)}
              placeholder={t.styling.colorsPlaceholder}
            />
          </Field>
          {colorTokens.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {colorTokens.map((token) => {
                const css = toCssColor(token);
                return (
                  <span key={token} className="lab-chip !cursor-default !gap-1.5 !pe-2">
                    {css && <span aria-hidden="true" className="h-3 w-3 rounded-full border border-white/30" style={{ background: css }} />}
                    {token}
                    <button
                      type="button"
                      onClick={() => removeColor(token)}
                      aria-label={`${t.common.remove} ${token}`}
                      className="grid h-4 w-4 place-items-center rounded-full opacity-60 transition hover:opacity-100"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                );
              })}
            </div>
          )}

          <Field label={t.styling.notes}>
            <textarea
              className="lab-input min-h-[5.5rem] resize-y"
              maxLength={400}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault();
                  void request({});
                }
              }}
              placeholder={t.styling.notesPlaceholder}
            />
          </Field>
          <p className="-mt-3 text-end text-[10px] lab-mono lab-muted" dir="ltr">{notes.length}/400</p>

          <div className="rounded-xl border lab-hairline bg-[var(--lab-panel-2)] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={"lab-mono inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] " + (profile ? "lab-accent" : "lab-muted")}>
                <span aria-hidden="true" className={"h-1.5 w-1.5 rounded-full " + (profile ? "bg-[var(--lab-accent)]" : "bg-[var(--lab-muted)]")} />
                {profile ? t.styling.profileOn : t.styling.profileOff}
              </span>
              {!profile && (
                <Link href="/lab/analyzer" className="lab-mono text-[10px] uppercase tracking-[0.14em] lab-accent hover:underline">
                  {t.styling.profileLink}
                </Link>
              )}
            </div>
            <p className="lab-muted mt-1.5 text-xs leading-5">
              {profile ? profile.archetype : t.styling.explainProfile}
            </p>
          </div>

          <button type="submit" disabled={busy || occasion.trim().length < 2} className="lab-btn lab-btn-primary w-full">
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? t.styling.loading : t.styling.submit}
            {!busy && <ArrowRight className={"h-4 w-4 " + arrow} />}
          </button>
        </form>

        <div className="space-y-5">
          {error && (
            <ErrorNote
              message={t.common.error}
              retryLabel={t.common.retry}
              onRetry={() => void request(lastRequest.current)}
            />
          )}

          {loading && (
            <div className="space-y-3">
              <ol className="flex flex-wrap items-center gap-x-4 gap-y-2" aria-live="polite">
                {t.styling.loadingSteps.map((step, i) => {
                  const state = i < loadingStep ? "done" : i === loadingStep ? "on" : "off";
                  return (
                    <li
                      key={step}
                      className={
                        "lab-mono inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] " +
                        (state === "on" ? "lab-accent" : state === "done" ? "text-[var(--lab-text)]" : "lab-muted opacity-60")
                      }
                    >
                      {state === "done" ? <Check className="h-3 w-3" /> : state === "on" ? <span aria-hidden="true" className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--lab-accent)]" /> : <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full border lab-hairline" />}
                      {step}
                    </li>
                  );
                })}
              </ol>
              <Pending label={t.styling.loading} />
            </div>
          )}

          {!loading && !result && !error && (
            <div className="lab-panel p-8">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-xl border lab-hairline bg-[var(--lab-chip)]">
                  <Sparkles className="h-5 w-5 lab-accent" />
                </span>
                <div>
                  <p className="font-semibold">{t.styling.emptyTitle}</p>
                  <p className="lab-muted mt-1 text-sm leading-6">{t.styling.emptyText}</p>
                </div>
              </div>
              <ol className="mt-7 space-y-4 border-t lab-hairline pt-6">
                {t.styling.steps.map((step, i) => (
                  <li key={step.title} className="flex items-start gap-3.5">
                    <span className="lab-mono mt-0.5 shrink-0 text-[11px] tracking-[0.2em] lab-accent">{String(i + 1).padStart(2, "0")}</span>
                    <div>
                      <p className="text-sm font-semibold">{step.title}</p>
                      <p className="lab-muted mt-0.5 text-sm leading-6">{step.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {!loading && result && (
            <article className="lab-panel overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b lab-hairline px-6 py-4">
                <p className="lab-kicker">{t.styling.resultKicker}</p>
                <button
                  type="button"
                  onClick={() => { setResult(null); setSaved(false); setError(false); setCopiedPrompt(false); }}
                  className="lab-mono text-[10px] uppercase tracking-[0.18em] lab-muted transition hover:text-[var(--lab-text)]"
                >
                  {t.styling.tryAgain}
                </button>
              </div>
              <div className="p-6">
                <h2 className="text-2xl font-bold tracking-tight">{result.title}</h2>
                <p className="lab-muted mt-2 leading-7">{result.concept}</p>

                {result.palette.length > 0 && (
                  <div className="mt-6">
                    <p className="lab-mono mb-2 text-[10px] uppercase tracking-[0.2em] lab-muted">{t.common.palette}</p>
                    <Swatches palette={result.palette} />
                  </div>
                )}

                {result.pieces.length > 0 && (
                  <div className="mt-6">
                    <p className="lab-mono mb-2 text-[10px] uppercase tracking-[0.2em] lab-muted">{t.common.pieces}</p>
                    <ul className="overflow-hidden rounded-xl border lab-hairline">
                      {result.pieces.map((piece, i) => {
                        const css = toCssColor(piece.color);
                        return (
                          <li key={piece.slot + i} className="grid gap-1 border-b lab-hairline bg-[var(--lab-panel-2)] p-4 last:border-b-0 sm:grid-cols-[9rem_1fr] sm:gap-4">
                            <span className="lab-mono text-[11px] uppercase tracking-[0.14em] lab-accent">{piece.slot}</span>
                            <div>
                              <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                                {css && <span aria-hidden="true" className="h-3 w-3 rounded-full border border-white/30" style={{ background: css }} />}
                                {piece.item}
                                {piece.color && <span className="lab-mono text-[10px] font-normal uppercase tracking-[0.12em] lab-muted">{piece.color}</span>}
                              </p>
                              {piece.detail && <p className="lab-muted mt-1 text-sm leading-6">{piece.detail}</p>}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}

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

                <div className="mt-6 border-t lab-hairline pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="lab-mono text-[10px] uppercase tracking-[0.2em] lab-muted">{t.styling.refineTitle}</p>
                    {refining && (
                      <span className="lab-mono inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] lab-accent" role="status">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        {t.styling.refining}
                      </span>
                    )}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {t.styling.refineChips.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        disabled={busy}
                        className="lab-chip disabled:opacity-50"
                        onClick={() => void request({ refine: chip, current: currentSummary() })}
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-7 flex flex-wrap items-center gap-3 border-t lab-hairline pt-5">
                  <button type="button" onClick={save} disabled={saved} className={"lab-btn " + (saved ? "lab-btn-ghost" : "lab-btn-primary")}>
                    <Bookmark className="h-4 w-4" />
                    {saved ? t.styling.saved : t.styling.save}
                  </button>
                  {saved && (
                    <Link href="/lab/me" className="lab-btn lab-btn-ghost">
                      {t.styling.openMe}
                    </Link>
                  )}
                  <Link href={generateHref} className="lab-btn lab-btn-ghost">
                    {t.styling.openGenerate}
                  </Link>
                </div>

                {result.imagePrompt && (
                  <div className="mt-4 rounded-xl border lab-hairline bg-[var(--lab-panel-2)] p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="lab-mono text-[10px] uppercase tracking-[0.16em] lab-muted">{t.styling.generateHint}</p>
                      <button
                        type="button"
                        onClick={() => void copyPrompt()}
                        className="lab-mono inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] lab-accent transition hover:opacity-80"
                      >
                        {copiedPrompt ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                        {copiedPrompt ? t.styling.promptCopied : t.styling.copyPrompt}
                      </button>
                    </div>
                    <p className="lab-mono mt-2 text-[11px] leading-5 lab-muted" dir="ltr">{result.imagePrompt}</p>
                  </div>
                )}
              </div>
            </article>
          )}
        </div>
      </div>
    </LabShell>
  );
}
