import { useState } from "react";
import { Plus, X } from "lucide-react";
import { Field, LabPageHead, LabShell, useLabCopy } from "@/components/lab/LabShell";
import { labStore, profileSummary, type LabWardrobeItem } from "@/lib/lab-store";
import { resolveLabLang } from "@/lib/lab-i18n";

export default function LabWardrobe() {
  const { t, language } = useLabCopy();
  const [items, setItems] = useState<LabWardrobeItem[]>(() => labStore.getWardrobe());
  const [name, setName] = useState("");
  const [category, setCategory] = useState(t.wardrobe.categories[0]);
  const [color, setColor] = useState("");
  const [reply, setReply] = useState("");
  const [asking, setAsking] = useState(false);

  const missing = t.wardrobe.categories.filter((cat) => !items.some((item) => item.category === cat));

  function add(event: React.FormEvent) {
    event.preventDefault();
    if (name.trim().length < 2) return;
    setItems(labStore.addWardrobeItem({ name: name.trim().slice(0, 80), category, color: color.trim().slice(0, 30) || "—" }));
    setName("");
    setColor("");
  }

  function remove(id: string) {
    setItems(labStore.removeWardrobeItem(id));
  }

  async function ask() {
    if (asking) return;
    setAsking(true);
    setReply("");
    const listing = items.map((item) => `${item.name} (${item.category}, ${item.color})`).join("; ");
    const profile = profileSummary(labStore.getProfile());
    try {
      const response = await fetch("/api/lab/advisor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: `Here is my wardrobe: ${listing || "empty"}. Which 2-3 pieces should I add next, and why? Keep it short.`,
          history: [],
          profile,
          language: resolveLabLang(language),
        }),
      });
      if (!response.ok) throw new Error("request failed");
      const data = await response.json();
      setReply(typeof data.reply === "string" ? data.reply : "");
    } catch {
      setReply(t.common.error);
    } finally {
      setAsking(false);
    }
  }

  return (
    <LabShell active="wardrobe">
      <LabPageHead kicker={t.wardrobe.kicker} title={t.wardrobe.title} lead={t.wardrobe.lead} />

      <div className="mt-10 grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="space-y-5">
          <form onSubmit={add} className="lab-panel space-y-4 p-6">
            <p className="lab-kicker">{t.wardrobe.addTitle}</p>
            <Field label={t.wardrobe.name}>
              <input
                className="lab-input"
                required
                minLength={2}
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t.wardrobe.namePlaceholder}
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t.wardrobe.category}>
                <select className="lab-input" value={category} onChange={(e) => setCategory(e.target.value)}>
                  {t.wardrobe.categories.map((cat) => <option key={cat}>{cat}</option>)}
                </select>
              </Field>
              <Field label={t.wardrobe.color}>
                <input
                  className="lab-input"
                  maxLength={30}
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  placeholder={t.wardrobe.colorPlaceholder}
                />
              </Field>
            </div>
            <button type="submit" disabled={name.trim().length < 2} className="lab-btn lab-btn-primary w-full">
              <Plus className="h-4 w-4" />
              {t.wardrobe.add}
            </button>
          </form>

          <section className="lab-panel p-6">
            <div className="flex items-baseline justify-between gap-3">
              <p className="lab-kicker">{t.wardrobe.gapsTitle}</p>
              <span className="lab-mono text-[10px] uppercase tracking-[0.16em] lab-muted">
                {items.length} {t.wardrobe.itemCount}
              </span>
            </div>
            {missing.length === 0 && items.length > 0 ? (
              <p className="mt-3 text-sm leading-6 text-emerald-500">{t.wardrobe.gapsGood}</p>
            ) : missing.length > 0 ? (
              <>
                <p className="lab-muted mt-3 text-sm">{t.wardrobe.gapsMissing}:</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {missing.map((cat) => (
                    <span key={cat} className="lab-chip !cursor-default">{cat}</span>
                  ))}
                </div>
              </>
            ) : (
              <p className="lab-muted mt-3 text-sm leading-6">{t.wardrobe.empty}</p>
            )}
            <button type="button" onClick={() => void ask()} disabled={asking || items.length === 0} className="lab-btn lab-btn-ghost mt-5 w-full">
              {asking ? t.wardrobe.asking : t.wardrobe.askAdvisor}
            </button>
            {(reply || asking) && (
              <div className="mt-4 rounded-xl border lab-hairline bg-[var(--lab-panel-2)] p-4">
                <p className="lab-mono text-[10px] uppercase tracking-[0.18em] lab-accent">{t.wardrobe.advisorTitle}</p>
                <p className="mt-2 whitespace-pre-line text-sm leading-7">{asking && !reply ? t.wardrobe.asking : reply}</p>
              </div>
            )}
            {!reply && !asking && items.length === 0 && (
              <p className="lab-muted mt-3 text-xs leading-5">{t.wardrobe.advisorEmpty}</p>
            )}
          </section>
        </div>

        <section className="lab-panel overflow-hidden">
          <div className="flex items-center justify-between border-b lab-hairline px-6 py-4">
            <p className="lab-kicker">{t.me.wardrobeKicker}</p>
            <span className="lab-mono text-[10px] uppercase tracking-[0.16em] lab-muted">{items.length} {t.wardrobe.itemCount}</span>
          </div>
          {items.length === 0 ? (
            <div className="grid min-h-[18rem] place-items-center p-8 text-center">
              <p className="lab-muted max-w-xs text-sm leading-6">{t.wardrobe.empty}</p>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--lab-line)]">
              {items.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-4 px-6 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{item.name}</p>
                    <p className="lab-mono mt-0.5 text-[10px] uppercase tracking-[0.14em] lab-muted">
                      {item.category} · {item.color}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => remove(item.id)}
                    aria-label={t.wardrobe.remove}
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border lab-hairline lab-muted transition hover:border-red-400/60 hover:text-red-400"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </LabShell>
  );
}
