import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Bookmark, ErrorNote, Field, LabPageHead, LabShell, Pending, Swatches, useLabCopy } from "@/components/lab/LabShell";
import { labStore, type LabPalette, type LabPiece } from "@/lib/lab-store";
import { resolveLabLang } from "@/lib/lab-i18n";

type Outfit = { name: string; mood: string; pieces: LabPiece[]; palette: LabPalette[]; tip: string };

export default function LabOutfits() {
  const { t, language, rtl } = useLabCopy();
  const [occasion, setOccasion] = useState(t.outfits.occasions[0]);
  const [vibe, setVibe] = useState(t.outfits.vibes[0]);
  const [season, setSeason] = useState(t.outfits.seasons[0]);
  const [budget, setBudget] = useState(t.outfits.budgets[1]);
  const [outfits, setOutfits] = useState<Outfit[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [savedName, setSavedName] = useState<string | null>(null);
  const arrow = rtl ? "rotate-180" : "";

  async function submit(event?: React.FormEvent) {
    event?.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(false);
    setSavedName(null);
    try {
      const response = await fetch("/api/lab/outfits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ occasion, vibe, season, budget, language: resolveLabLang(language) }),
      });
      if (!response.ok) throw new Error("request failed");
      const data = await response.json();
      setOutfits(Array.isArray(data.outfits) ? data.outfits : []);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  function save(outfit: Outfit) {
    labStore.addLook({
      title: outfit.name,
      concept: outfit.mood,
      palette: outfit.palette,
      pieces: outfit.pieces,
      tips: outfit.tip ? [outfit.tip] : [],
    });
    setSavedName(outfit.name);
  }

  return (
    <LabShell active="outfits">
      <LabPageHead kicker={t.outfits.kicker} title={t.outfits.title} lead={t.outfits.lead} />

      <form onSubmit={submit} className="lab-panel mt-10 grid gap-5 p-6 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
        <Field label={t.common.occasion}>
          <select className="lab-input" value={occasion} onChange={(e) => setOccasion(e.target.value)}>
            {t.outfits.occasions.map((o) => <option key={o}>{o}</option>)}
          </select>
        </Field>
        <Field label={t.common.vibe}>
          <select className="lab-input" value={vibe} onChange={(e) => setVibe(e.target.value)}>
            {t.outfits.vibes.map((v) => <option key={v}>{v}</option>)}
          </select>
        </Field>
        <Field label={t.common.season}>
          <select className="lab-input" value={season} onChange={(e) => setSeason(e.target.value)}>
            {t.outfits.seasons.map((s) => <option key={s}>{s}</option>)}
          </select>
        </Field>
        <Field label={t.common.budget}>
          <select className="lab-input" value={budget} onChange={(e) => setBudget(e.target.value)}>
            {t.outfits.budgets.map((b) => <option key={b}>{b}</option>)}
          </select>
        </Field>
        <button type="submit" disabled={loading} className="lab-btn lab-btn-primary w-full">
          {loading ? t.outfits.loading : t.outfits.submit}
          {!loading && <ArrowRight className={"h-4 w-4 " + arrow} />}
        </button>
      </form>

      <div className="mt-8 space-y-5">
        {error && <ErrorNote message={t.common.error} retryLabel={t.common.retry} onRetry={() => void submit()} />}

        {loading && (
          <div className="grid gap-5 md:grid-cols-2">
            <Pending label={t.outfits.loading} />
            <Pending label={t.outfits.loading} />
          </div>
        )}

        {!loading && !error && outfits.length === 0 && (
          <div className="lab-panel grid min-h-[16rem] place-items-center p-8 text-center">
            <div className="max-w-sm">
              <p className="lab-kicker">{t.outfits.resultKicker}</p>
              <p className="mt-4 font-semibold">{t.outfits.emptyTitle}</p>
              <p className="lab-muted mt-2 text-sm leading-6">{t.outfits.emptyText}</p>
            </div>
          </div>
        )}

        {!loading && outfits.length > 0 && (
          <div className="grid gap-5 md:grid-cols-2">
            {outfits.map((outfit, index) => (
              <article key={outfit.name + index} className="lab-panel flex flex-col overflow-hidden">
                <div className="flex items-start justify-between gap-3 border-b lab-hairline px-5 py-4">
                  <div>
                    <p className="lab-mono text-[10px] uppercase tracking-[0.2em] lab-muted">{String(index + 1).padStart(2, "0")} · {outfit.mood}</p>
                    <h2 className="mt-1 text-xl font-bold tracking-tight">{outfit.name}</h2>
                  </div>
                </div>
                <div className="flex flex-1 flex-col gap-5 p-5">
                  {outfit.palette.length > 0 && <Swatches palette={outfit.palette} size="sm" />}
                  <ul className="space-y-2">
                    {outfit.pieces.map((piece, i) => (
                      <li key={piece.slot + i} className="flex items-start gap-3 rounded-xl border lab-hairline bg-[var(--lab-panel-2)] p-3">
                        <span className="lab-mono w-24 shrink-0 text-[10px] uppercase tracking-[0.14em] lab-accent">{piece.slot}</span>
                        <span className="text-sm leading-6">
                          <span className="font-semibold">{piece.item}</span>
                          {piece.detail ? <span className="lab-muted"> — {piece.detail}</span> : piece.color ? <span className="lab-muted"> — {piece.color}</span> : null}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {outfit.tip && (
                    <p className="border-t lab-hairline pt-4 text-sm leading-6">
                      <span className="lab-mono me-2 text-[10px] uppercase tracking-[0.18em] lab-muted">{t.common.tips}</span>
                      {outfit.tip}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => save(outfit)}
                    disabled={savedName === outfit.name}
                    className={"lab-btn mt-auto " + (savedName === outfit.name ? "lab-btn-ghost" : "lab-btn-primary")}
                  >
                    <Bookmark className="h-4 w-4" />
                    {savedName === outfit.name ? t.common.saved : t.common.saveLook}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </LabShell>
  );
}
