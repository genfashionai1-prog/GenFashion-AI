import { Link } from "wouter";
import { ArrowRight } from "lucide-react";
import { LabPageHead, LabShell, useLabCopy } from "@/components/lab/LabShell";

export default function LabAbout() {
  const { t, rtl } = useLabCopy();
  const arrow = rtl ? "rotate-180" : "";

  return (
    <LabShell active="about">
      <LabPageHead kicker={t.about.kicker} title={t.about.title} lead={t.about.lead} />

      <section className="mt-10 grid gap-5 lg:grid-cols-3">
        <div className="lab-panel p-6 lg:col-span-1">
          <p className="lab-kicker">{t.about.visionTitle}</p>
          <p className="mt-4 text-lg font-semibold leading-8">{t.about.visionText}</p>
        </div>
        <div className="lg:col-span-2">
          <p className="lab-kicker">{t.about.pillarsTitle}</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {t.about.pillars.map((p, i) => (
              <article key={p.title} className="lab-panel-flat p-5">
                <span className="lab-mono text-[10px] tracking-[0.22em] lab-accent">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-3 font-bold">{p.title}</h3>
                <p className="lab-muted mt-2 text-sm leading-6">{p.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="mt-14">
        <p className="lab-kicker">{t.about.stackTitle}</p>
        <div className="mt-5 overflow-hidden rounded-2xl border lab-hairline">
          {t.about.stack.map((row) => (
            <div key={row.layer} className="grid gap-2 border-b lab-hairline bg-[var(--lab-panel)] p-5 last:border-b-0 sm:grid-cols-[10rem_1fr_1.4fr] sm:items-start sm:gap-6">
              <span className="lab-mono text-[11px] uppercase tracking-[0.2em] lab-accent">{row.layer}</span>
              <span className="text-sm font-semibold">{row.tech}</span>
              <span className="lab-muted text-sm leading-6">{row.text}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-14">
        <p className="lab-kicker">{t.about.pipelineTitle}</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {t.about.pipeline.map((step) => (
            <article key={step.step} className="lab-panel-flat relative p-5">
              <span className="lab-mono absolute end-4 top-4 text-[10px] tracking-[0.22em] lab-muted">{step.step}</span>
              <div className="h-9 w-9 rounded-lg border lab-hairline bg-[var(--lab-chip)]" aria-hidden="true" />
              <h3 className="mt-4 font-bold">{step.title}</h3>
              <p className="lab-muted mt-1.5 text-sm leading-6">{step.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-14 grid gap-8 rounded-2xl border lab-hairline bg-[var(--lab-panel)] p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-center">
        <div>
          <p className="lab-kicker">{t.about.principlesTitle}</p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {t.about.principles.map((principle) => (
              <li key={principle} className="flex items-start gap-3 text-sm leading-6">
                <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--lab-accent)]" />
                {principle}
              </li>
            ))}
          </ul>
        </div>
        <Link href="/lab#modules" className="lab-btn lab-btn-primary shrink-0">
          {t.about.cta}
          <ArrowRight className={"h-4 w-4 " + arrow} />
        </Link>
      </section>
    </LabShell>
  );
}
