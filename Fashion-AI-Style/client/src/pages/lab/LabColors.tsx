import { useMemo, useState } from "react";
import { Check, Copy } from "lucide-react";
import { LabPageHead, LabShell, useLabCopy } from "@/components/lab/LabShell";
import {
  buildHarmonies, colorPresets, contrastRatio, hexToHsl, hexToRgb, normalizeHex,
} from "@/lib/lab-color";

export default function LabColors() {
  const { t } = useLabCopy();
  const [base, setBase] = useState("#3d50e0");
  const [copied, setCopied] = useState<string | null>(null);

  const hex = normalizeHex(base);
  const rgb = useMemo(() => hexToRgb(hex), [hex]);
  const hsl = useMemo(() => hexToHsl(hex), [hex]);
  const harmonies = useMemo(() => buildHarmonies(hex), [hex]);
  const onLight = contrastRatio(hex, "#ffffff");
  const onDark = contrastRatio(hex, "#0a0e22");

  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(value);
      window.setTimeout(() => setCopied((current) => (current === value ? null : current)), 1400);
    } catch {
      /* clipboard may be blocked */
    }
  }

  const labels: Record<string, string> = t.colors.harmonies;

  return (
    <LabShell active="colors">
      <LabPageHead kicker={t.colors.kicker} title={t.colors.title} lead={t.colors.lead} />

      <div className="mt-10 grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        <section className="lab-panel h-fit p-6">
          <p className="lab-mono text-[10px] uppercase tracking-[0.2em] lab-muted">{t.colors.base}</p>
          <div className="mt-3 flex items-center gap-3">
            <input
              type="color"
              value={hex}
              onChange={(e) => setBase(e.target.value)}
              aria-label={t.colors.base}
              className="h-12 w-14 cursor-pointer rounded-xl border lab-hairline bg-transparent p-1"
            />
            <input
              className="lab-input lab-mono uppercase"
              value={base}
              maxLength={7}
              onChange={(e) => setBase(e.target.value)}
              onBlur={() => setBase(normalizeHex(base))}
              aria-label={t.colors.base}
              dir="ltr"
            />
          </div>

          <div className="mt-5 overflow-hidden rounded-xl border lab-hairline">
            <div className="h-28" style={{ background: hex }} />
            <div className="grid grid-cols-3 divide-x divide-[var(--lab-line)] border-t lab-hairline bg-[var(--lab-panel-2)] text-center">
              <div className="p-3">
                <p className="lab-mono text-[10px] uppercase lab-muted">HEX</p>
                <p className="lab-mono mt-1 text-xs font-semibold uppercase">{hex}</p>
              </div>
              <div className="p-3">
                <p className="lab-mono text-[10px] uppercase lab-muted">RGB</p>
                <p className="lab-mono mt-1 text-xs font-semibold">{rgb.r} {rgb.g} {rgb.b}</p>
              </div>
              <div className="p-3">
                <p className="lab-mono text-[10px] uppercase lab-muted">HSL</p>
                <p className="lab-mono mt-1 text-xs font-semibold">{hsl.h} {hsl.s} {hsl.l}</p>
              </div>
            </div>
          </div>

          <p className="lab-mono mt-6 text-[10px] uppercase tracking-[0.2em] lab-muted">{t.colors.pick}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {colorPresets.map((preset) => (
              <button
                key={preset.hex}
                type="button"
                onClick={() => setBase(preset.hex)}
                aria-pressed={hex === preset.hex}
                className="lab-chip"
                data-active={hex === preset.hex}
              >
                <span className="h-3 w-3 rounded-full border border-white/30" style={{ background: preset.hex }} />
                {preset.name}
              </button>
            ))}
          </div>

          <div className="mt-6 border-t lab-hairline pt-5">
            <p className="lab-kicker">{t.colors.usageTitle}</p>
            <p className="lab-muted mt-2 text-sm leading-6">{t.colors.usage}</p>
          </div>
        </section>

        <div className="space-y-5">
          <section className="lab-panel p-6">
            <p className="lab-mono text-[10px] uppercase tracking-[0.2em] lab-muted">{t.colors.contrastTitle}</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {[
                { key: "light", bg: "#ffffff", fg: "#0a0e22", ratio: onLight, label: t.colors.onLight },
                { key: "dark", bg: "#0a0e22", fg: "#eef1ff", ratio: onDark, label: t.colors.onDark },
              ].map((row) => (
                <div key={row.key} className="overflow-hidden rounded-xl border lab-hairline">
                  <div className="flex h-20 items-center justify-center" style={{ background: row.bg }}>
                    <span className="lab-mono rounded-md px-3 py-1 text-xs font-bold" style={{ background: hex, color: row.fg }}>
                      Aa · {hex}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t lab-hairline bg-[var(--lab-panel-2)] px-3 py-2.5 text-xs">
                    <span className="lab-muted">{row.label}</span>
                    <span className={"lab-mono font-semibold " + (row.ratio >= 4.5 ? "text-emerald-500" : "text-amber-500")}>
                      {row.ratio.toFixed(2)} · {row.ratio >= 4.5 ? t.colors.good : t.colors.weak}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="lab-panel p-6">
            <p className="lab-mono text-[10px] uppercase tracking-[0.2em] lab-muted">{t.common.palette}</p>
            <div className="mt-4 space-y-4">
              {harmonies.map((harmony) => (
                <div key={harmony.id}>
                  <p className="text-sm font-semibold">{labels[harmony.id] || harmony.id}</p>
                  <div className="mt-2 grid gap-2 sm:grid-cols-4 lg:grid-cols-5">
                    {harmony.colors.map((color, i) => (
                      <button
                        key={harmony.id + color + i}
                        type="button"
                        onClick={() => void copy(color)}
                        title={t.colors.copy}
                        className="lab-swatch group text-start"
                      >
                        <div className="h-14" style={{ background: color }} />
                        <div className="flex items-center justify-between gap-1 border-t lab-hairline px-2 py-1.5">
                          <span className="lab-mono text-[10px] uppercase">{color}</span>
                          {copied === color ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3 lab-muted" />}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            {copied && <p role="status" className="lab-mono mt-3 text-[10px] uppercase tracking-[0.18em] lab-accent">{t.colors.copied}: {copied}</p>}
          </section>
        </div>
      </div>
    </LabShell>
  );
}
