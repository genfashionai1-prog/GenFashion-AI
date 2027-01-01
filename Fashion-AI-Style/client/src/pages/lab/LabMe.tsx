import { useState } from "react";
import { Link } from "wouter";
import { Trash2 } from "lucide-react";
import { LabPageHead, LabShell, Swatches, useLabCopy } from "@/components/lab/LabShell";
import { labStore, type LabLook, type LabStyleProfile, type LabWardrobeItem } from "@/lib/lab-store";

export default function LabMe() {
  const { t, rtl } = useLabCopy();
  const [profile, setProfile] = useState<LabStyleProfile | null>(() => labStore.getProfile());
  const [looks, setLooks] = useState<LabLook[]>(() => labStore.getLooks());
  const [wardrobe, setWardrobe] = useState<LabWardrobeItem[]>(() => labStore.getWardrobe());
  const [notice, setNotice] = useState("");
  const arrow = rtl ? "rotate-180" : "";

  function removeLook(id: string) {
    setLooks(labStore.removeLook(id));
  }

  function reset() {
    labStore.reset();
    setProfile(null);
    setLooks([]);
    setWardrobe([]);
    setNotice(t.me.resetDone);
  }

  return (
    <LabShell active="me">
      <LabPageHead kicker={t.me.kicker} title={t.me.title} lead={t.me.lead} />

      <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_0.9fr]">
        <section className="lab-panel overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b lab-hairline px-6 py-4">
            <p className="lab-kicker">{t.me.profileKicker}</p>
            {profile && (
              <span className="lab-mono text-[10px] uppercase tracking-[0.16em] lab-muted">
                {t.me.updatedLabel}: {new Date(profile.updatedAt).toLocaleDateString()}
              </span>
            )}
          </div>
          {profile ? (
            <div className="space-y-6 p-6">
              <div>
                <p className="lab-mono text-[10px] uppercase tracking-[0.18em] lab-muted">{t.me.archetypeLabel}</p>
                <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight sm:text-3xl">{profile.archetype}</h2>
                <p className="lab-muted mt-2 leading-7">{profile.summary}</p>
              </div>

              {profile.traits.length > 0 && (
                <div className="space-y-2.5">
                  {profile.traits.map((trait) => (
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
              )}

              {profile.palette.length > 0 && <Swatches palette={profile.palette} size="sm" />}

              {profile.tips.length > 0 && (
                <ul className="space-y-2 border-t lab-hairline pt-5">
                  {profile.tips.map((tip, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm leading-6">
                      <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--lab-accent)]" />
                      {tip}
                    </li>
                  ))}
                </ul>
              )}

              <div className="flex flex-wrap gap-3 border-t lab-hairline pt-5">
                <Link href="/lab/analyzer" className="lab-btn lab-btn-ghost">{t.me.createProfile}</Link>
                <Link href="/lab/styling" className="lab-btn lab-btn-primary">{t.me.openStyling}</Link>
              </div>
            </div>
          ) : (
            <div className="grid min-h-[16rem] place-items-center p-8 text-center">
              <div className="max-w-sm">
                <p className="font-semibold">{t.me.noProfile}</p>
                <p className="lab-muted mt-2 text-sm leading-6">{t.me.noProfileText}</p>
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  <Link href="/lab/analyzer" className="lab-btn lab-btn-primary">{t.me.createProfile}</Link>
                  <Link href="/lab/styling" className="lab-btn lab-btn-ghost">{t.me.openStyling}</Link>
                </div>
              </div>
            </div>
          )}
        </section>

        <div className="space-y-6">
          <section className="lab-panel-flat p-6">
            <div className="flex items-center justify-between gap-3">
              <p className="lab-kicker">{t.me.wardrobeKicker}</p>
              <span className="lab-mono text-[10px] uppercase tracking-[0.16em] lab-muted">{wardrobe.length} {t.me.piecesLabel}</span>
            </div>
            <p className="lab-muted mt-3 text-sm leading-6">{t.wardrobe.lead}</p>
            <Link href="/lab/wardrobe" className="lab-btn lab-btn-ghost mt-4 w-full">
              {t.me.openWardrobe}
              <span className={arrow}>→</span>
            </Link>
          </section>

          <section className="lab-panel-flat p-6">
            <p className="lab-kicker">{t.me.looksKicker}</p>
            {looks.length === 0 ? (
              <p className="lab-muted mt-3 text-sm leading-6">{t.me.noLooks}</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {looks.map((look) => (
                  <li key={look.id} className="rounded-xl border lab-hairline bg-[var(--lab-panel-2)] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold">{look.title}</p>
                        {look.concept && <p className="lab-muted mt-1 text-sm leading-6">{look.concept}</p>}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeLook(look.id)}
                        aria-label={t.me.removeLook}
                        className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border lab-hairline lab-muted transition hover:border-red-400/60 hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {look.palette.length > 0 && <div className="mt-3"><Swatches palette={look.palette} size="sm" /></div>}
                    {look.pieces.length > 0 && (
                      <p className="lab-muted mt-3 text-xs leading-6">
                        {look.pieces.map((piece) => `${piece.slot}: ${piece.item}`).join(" · ")}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border lab-hairline p-5">
            <p className="lab-muted text-xs leading-5">{t.me.privacyNote}</p>
            <button type="button" onClick={reset} className="lab-btn lab-btn-ghost !px-3 !py-1.5 text-xs">
              {t.me.reset}
            </button>
            {notice && <p role="status" className="w-full text-xs lab-accent">{notice}</p>}
          </section>
        </div>
      </div>
    </LabShell>
  );
}
