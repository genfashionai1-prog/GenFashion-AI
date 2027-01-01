import { Link } from "wouter";
import { ArrowRight, Sparkles } from "lucide-react";
import { ArrowUpRight, LabArt, LabShell, useLabCopy } from "@/components/lab/LabShell";

export default function LabHome() {
  const { t, rtl } = useLabCopy();
  const arrow = rtl ? "rotate-180" : "";

  return (
    <LabShell active="home">
      <section className="grid items-center gap-10 lg:grid-cols-[1.02fr_0.98fr] lg:gap-14">
        <div>
          <p className="lab-mono text-[11px] uppercase tracking-[0.26em] text-[var(--lab-muted)]">{t.home.kicker}</p>
          <h1 className="mt-3 text-4xl font-extrabold leading-[0.98] tracking-[-0.04em] sm:text-6xl lg:text-[4.2rem]">
            {t.shell.brand}
            <span className="mt-1 block text-[var(--lab-accent)]">{t.home.title}</span>
          </h1>
          <p className="mt-5 max-w-xl text-xl font-semibold leading-snug sm:text-2xl">{t.home.headline}</p>
          <p className="lab-muted mt-4 max-w-lg leading-7">{t.home.lead}</p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link href="/lab/styling" className="lab-btn lab-btn-primary">
              {t.home.ctaPrimary}
              <ArrowRight className={"h-4 w-4 " + arrow} />
            </Link>
            <Link href="/quiz" className="lab-btn lab-btn-ghost">
              {t.home.ctaSecondary}
            </Link>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 border-t lab-hairline pt-5">
            <div>
              <p className="lab-mono text-[10px] uppercase tracking-[0.22em] lab-muted">{t.home.statusLabel}</p>
              <p className="mt-1 inline-flex items-center gap-2 text-sm font-semibold">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                </span>
                {t.home.statusValue}
              </p>
            </div>
            <p className="lab-muted text-sm">{t.home.statusNote}</p>
          </div>
        </div>
        <div className="flex justify-center lg:justify-end">
          <LabArt />
        </div>
      </section>

      <section className="mt-14">
        <div className="max-w-2xl">
          <p className="lab-kicker">{t.home.layersKicker}</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">{t.home.layersTitle}</h2>
          <p className="lab-muted mt-3 leading-7">{t.home.layersLead}</p>
        </div>
        <div className="mt-8 grid gap-5 lg:grid-cols-3">
          {t.home.layers.map((layer) => (
            <article key={layer.num} className="flex flex-col rounded-2xl border lab-hairline bg-[var(--lab-panel)] p-6">
              <div className="flex items-start justify-between gap-3">
                <span className="lab-mono text-[11px] tracking-[0.24em] lab-accent">{layer.num}</span>
                <span className="inline-flex items-center gap-1.5 rounded-full border lab-hairline px-2.5 py-1 text-[10px] font-semibold lab-muted">
                  {layer.soon ? <Sparkles className="h-3 w-3" /> : <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />}
                  {layer.audience}
                </span>
              </div>
              <h3 className="mt-4 text-xl font-bold tracking-tight sm:text-2xl">{layer.name}</h3>
              <p className="lab-muted mt-2 text-sm leading-6">{layer.text}</p>
              <ul className="mt-5 space-y-1 border-t lab-hairline pt-4">
                {layer.items.map((item) => {
                  const body = (
                    <>
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--lab-accent)]" />
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold">{item.name}</span>
                        <span className="lab-muted block text-xs leading-5">{item.text}</span>
                      </span>
                    </>
                  );
                  return (
                    <li key={item.name}>
                      {item.href && !layer.soon ? (
                        <Link
                          href={item.href}
                          className="group -mx-2 flex gap-3 rounded-lg px-2 py-2 transition hover:bg-[var(--lab-panel-2)]"
                        >
                          {body}
                          <ArrowUpRight className="ms-auto h-4 w-4 shrink-0 self-center lab-muted transition group-hover:text-[var(--lab-accent)]" />
                        </Link>
                      ) : (
                        <div className="flex gap-3 px-0.5 py-2 opacity-75">{body}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-16">
        <div className="max-w-2xl">
          <p className="lab-kicker">{t.home.ecoKicker}</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">{t.home.ecoTitle}</h2>
          <p className="lab-muted mt-3 leading-7">{t.home.ecoLead}</p>
        </div>

        <div className="mt-8 grid gap-5 lg:grid-cols-3">
          {t.home.ecoSystems.map((system) => (
            <Link
              key={system.num}
              href={system.href}
              className="group flex flex-col rounded-2xl border lab-hairline bg-[var(--lab-panel)] p-6 transition hover:border-[var(--lab-accent)] hover:bg-[var(--lab-panel-2)]"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="lab-mono text-[11px] tracking-[0.24em] lab-accent">{system.num}</span>
                <ArrowUpRight className="h-4 w-4 lab-muted transition group-hover:text-[var(--lab-accent)]" />
              </div>
              <h3 className="mt-4 text-xl font-bold tracking-tight sm:text-2xl group-hover:text-[var(--lab-accent)]">{system.name}</h3>
              <p className="lab-mono mt-2 text-[11px] uppercase leading-5 tracking-[0.14em] lab-accent">{system.tag}</p>
              <p className="lab-muted mt-3 text-sm leading-6">{system.text}</p>
            </Link>
          ))}
        </div>

        <div className="relative mt-6 rounded-2xl border-2 border-[var(--lab-accent)]/50 bg-gradient-to-br from-[var(--lab-panel-2)] to-[var(--lab-panel)] p-6 sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="max-w-2xl">
              <p className="lab-mono text-[11px] uppercase tracking-[0.24em] lab-accent">{t.home.ecoSharedTag}</p>
              <h3 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">{t.home.ecoSharedTitle}</h3>
              <p className="lab-muted mt-2 text-sm leading-6">{t.home.ecoSharedText}</p>
            </div>
            <Link href="/lab/me" className="lab-btn lab-btn-ghost shrink-0">
              {t.nav.me}
              <ArrowRight className={"h-4 w-4 " + arrow} />
            </Link>
          </div>
          <div className="mt-6 rounded-xl border lab-hairline bg-[var(--lab-panel)] p-5">
            <p className="lab-mono text-[10px] uppercase tracking-[0.22em] lab-muted">{t.home.ecoExampleLabel}</p>
            <p className="mt-2 text-sm leading-7 sm:text-base">{t.home.ecoExample}</p>
            <ol className="mt-4 flex flex-col gap-2 border-t lab-hairline pt-4 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
              {t.home.ecoSteps.map((step, i) => (
                <li key={step} className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-2 rounded-full border lab-hairline px-3 py-1 text-xs font-semibold">
                    <span className="lab-mono text-[10px] lab-accent">{String(i + 1).padStart(2, "0")}</span>
                    {step}
                  </span>
                  {i < t.home.ecoSteps.length - 1 && <ArrowRight className={"h-3.5 w-3.5 lab-muted " + arrow} />}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="mt-12 grid gap-6 border-y lab-hairline py-8 sm:grid-cols-3">
        {t.home.stats.map((stat) => (
          <div key={stat.label}>
            <p className="text-4xl font-extrabold tracking-tight sm:text-5xl">{stat.value}</p>
            <p className="lab-muted mt-1 text-sm leading-6">{stat.label}</p>
          </div>
        ))}
      </section>

      <section className="mt-16">
        <div className="max-w-2xl">
          <p className="lab-kicker">{t.home.modulesKicker}</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">{t.home.modulesTitle}</h2>
          <p className="lab-muted mt-3 leading-7">{t.home.modulesLead}</p>
        </div>
        <div className="mt-8 grid gap-px overflow-hidden rounded-2xl border lab-hairline bg-[var(--lab-line)] sm:grid-cols-2 lg:grid-cols-4">
          {t.home.modules.map((mod, i) => (
            <Link key={mod.href} href={mod.href} className="group flex min-h-[11.5rem] flex-col bg-[var(--lab-panel)] p-5 transition hover:bg-[var(--lab-panel-2)]">
              <span className="lab-mono text-[10px] tracking-[0.22em] lab-muted">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-4 text-lg font-bold tracking-tight group-hover:text-[var(--lab-accent)]">{mod.name}</h3>
              <p className="lab-muted mt-2 text-sm leading-6">{mod.text}</p>
              <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-xs font-semibold lab-accent">
                <ArrowRight className={"h-3.5 w-3.5 transition group-hover:translate-x-0.5 " + arrow} />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-16 rounded-2xl border lab-hairline bg-[var(--lab-panel)] p-6 sm:p-9">
        <p className="lab-kicker">{t.home.flowKicker}</p>
        <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">{t.home.flowTitle}</h2>
        <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {t.home.flow.map((step, i) => (
            <div key={step.step} className="relative border-t lab-hairline pt-5">
              <span className="lab-mono absolute -top-2.5 start-0 bg-[var(--lab-panel)] pe-3 text-[11px] tracking-[0.24em] lab-accent">{step.step}</span>
              <h3 className="text-base font-bold">{step.title}</h3>
              <p className="lab-muted mt-1.5 text-sm leading-6">{step.text}</p>
              {i < t.home.flow.length - 1 && <span aria-hidden="true" className="lab-mono absolute end-0 -top-2.5 bg-[var(--lab-panel)] ps-3 text-[11px] lab-muted">→</span>}
            </div>
          ))}
        </div>
      </section>

      <section className="mt-16 overflow-hidden rounded-2xl border lab-hairline bg-gradient-to-br from-[var(--lab-panel-2)] to-[var(--lab-panel)] p-7 sm:p-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{t.home.ctaTitle}</h2>
            <p className="lab-muted mt-3 leading-7">{t.home.ctaText}</p>
          </div>
          <Link href="/lab/styling" className="lab-btn lab-btn-primary shrink-0">
            {t.home.ctaBtn}
            <ArrowRight className={"h-4 w-4 " + arrow} />
          </Link>
        </div>
      </section>
    </LabShell>
  );
}
