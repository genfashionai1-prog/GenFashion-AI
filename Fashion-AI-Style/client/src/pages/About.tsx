import { Link } from "wouter";
import { ArrowRight, Target, ShieldCheck, ShoppingBag, Sparkles, Users } from "lucide-react";
import { useTheme } from "@/hooks/useTheme";

export default function About() {
  const ar = useTheme().language === "arabic";
  const tr = (en: string, arabic: string) => ar ? arabic : en;
  const pillars = [
    { icon: Target, title: tr("Discover at your pace", "اكتشف على راحتك"), text: tr("Explore looks, save what catches your eye, and skip anything that does not feel like you.", "استكشف الإطلالات واحفظ ما يعجبك وتجاوز ما لا يناسب ذوقك.") },
    { icon: Sparkles, title: tr("Make it personal", "اجعل التجربة شخصية"), text: tr("Your Style DNA keeps the colors, fits, and occasions you choose together in one editable profile.", "تجمع بصمة أسلوبك الألوان والقصّات والمناسبات التي تختارها في ملف قابل للتعديل.") },
    { icon: ShoppingBag, title: tr("Shop with context", "تسوّق بوضوح"), text: tr("Find independent stores and see how a product relates to your preferences before you explore it.", "اكتشف المتاجر المستقلة وتعرّف على صلة المنتج بتفضيلاتك قبل تصفحه.") },
  ];
  const steps = [tr("Explore inspiration", "اكتشف الإلهام"), tr("Shape your Style DNA", "كوّن بصمة أسلوبك"), tr("Find pieces that fit", "اعثر على قطع تناسبك")];

  return (
    <main dir={ar ? "rtl" : "ltr"} className="overflow-hidden bg-background text-foreground">
      <section className="relative isolate border-b border-border/60 px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
        <div aria-hidden="true" className="pointer-events-none absolute -top-48 start-1/4 h-[32rem] w-[32rem] rounded-full bg-purple-600/15 blur-[120px]" />
        <div className="relative mx-auto grid max-w-7xl items-end gap-10 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-purple-400/25 bg-purple-500/10 px-3 py-1.5 text-xs font-semibold text-purple-300"><Sparkles className="h-3.5 w-3.5" />{tr("ABOUT GENFASHIONAI", "عن GENFASHIONAI")}</span>
            <h1 className="mt-6 text-4xl font-extrabold leading-[1.06] tracking-tight sm:text-6xl lg:text-7xl">{tr("Style should feel like", "يُفترض أن يعكس أسلوبك")}&nbsp;<span className="text-gradient">{tr("you.", "شخصيتك.")}</span></h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-muted-foreground sm:text-xl">{tr("GenFashionAI brings personal style discovery, an editable Style DNA, independent fashion stores, and a community together in one place.", "تجمع GenFashionAI اكتشاف الأسلوب الشخصي وبصمة أسلوب قابلة للتعديل ومتاجر أزياء مستقلة ومجتمعاً واحداً في مكان واحد.")}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/discover" className="inline-flex items-center gap-2 rounded-xl bg-purple-600 px-5 py-3 font-semibold text-white shadow-lg shadow-purple-950/20 transition hover:bg-purple-500">{tr("Start discovering", "ابدأ الاكتشاف")}<ArrowRight className={`h-4 w-4 ${ar ? "rotate-180" : ""}`} /></Link>
              <Link href="/marketplace" className="inline-flex items-center gap-2 rounded-xl border border-border bg-card/70 px-5 py-3 font-semibold transition hover:border-purple-400/40 hover:bg-card">{tr("Visit marketplace", "تصفح السوق")}</Link>
            </div>
          </div>
          <div className="rounded-[1.75rem] border border-border bg-card/65 p-5 shadow-2xl shadow-purple-950/10 sm:p-7">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-purple-300">{tr("A considered experience", "تجربة مدروسة")}</p>
            <div className="mt-5 space-y-3">
              {steps.map((step, index) => <div key={step} className="flex items-center gap-4 rounded-2xl border border-border/70 bg-background/70 p-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-purple-500/10 text-sm font-bold text-purple-300">0{index + 1}</span>
                <span className="font-semibold">{step}</span>
              </div>)}
            </div>
            <p className="mt-5 text-sm leading-6 text-muted-foreground">{tr("Your preferences remain editable, and you decide whether your feedback helps improve recommendations.", "تفضيلاتك قابلة للتعديل، وأنت من يقرر إن كانت ملاحظاتك ستُستخدم لتحسين التوصيات.")}</p>
          </div>
        </div>
      </section>

      <section className="px-4 py-20 sm:px-6 sm:py-24 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-purple-400">{tr("What guides us", "ما يوجّهنا")}</p>
            <h2 className="mt-4 text-3xl font-bold sm:text-4xl">{tr("A more useful kind of fashion platform.", "منصة أزياء أكثر فائدة.")}</h2>
          </div>
          <div className="mt-9 grid gap-4 md:grid-cols-3">
            {pillars.map(({ icon: Icon, title, text }) => <article key={title} className="rounded-2xl border border-border bg-card/50 p-6 transition hover:-translate-y-1 hover:border-purple-400/30 hover:bg-card">
              <span className="grid h-11 w-11 place-items-center rounded-xl border border-purple-400/20 bg-purple-500/10 text-purple-300"><Icon className="h-5 w-5" /></span>
              <h3 className="mt-5 text-xl font-bold">{title}</h3>
              <p className="mt-3 text-sm leading-7 text-muted-foreground">{text}</p>
            </article>)}
          </div>
        </div>
      </section>

      <section className="px-4 pb-20 sm:px-6 sm:pb-24 lg:px-8">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[1.75rem] border border-purple-400/20 bg-gradient-to-br from-purple-950/40 via-card to-card p-7 sm:p-10 lg:p-14">
          <div aria-hidden="true" className="pointer-events-none absolute -end-24 -top-32 h-80 w-80 rounded-full bg-purple-500/15 blur-[90px]" />
          <div className="relative flex flex-col gap-7 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-purple-300"><Users className="h-4 w-4" />{tr("Built around people", "مصممة للناس")}</span>
              <h2 className="mt-4 text-3xl font-bold sm:text-4xl">{tr("Your style, your choices.", "أسلوبك، واختياراتك.")}</h2>
              <p className="mt-4 leading-7 text-muted-foreground">{tr("Whether you are finding your taste, sharing an outfit, or discovering a new store, GenFashionAI gives you room to explore on your terms.", "سواء كنت تكتشف ذوقك أو تشارك إطلالة أو تبحث عن متجر جديد، تمنحك GenFashionAI مساحة للاستكشاف بطريقتك.")}</p>
            </div>
            <div className="flex shrink-0 flex-col gap-3 sm:flex-row lg:flex-col">
              <Link href="/social" className="inline-flex items-center justify-center gap-2 rounded-xl bg-purple-600 px-5 py-3 font-semibold text-white transition hover:bg-purple-500"><Users className="h-4 w-4" />{tr("Meet the community", "اكتشف المجتمع")}</Link>
              <Link href="/privacy" className="inline-flex items-center justify-center gap-2 rounded-xl border border-border px-5 py-3 font-semibold text-muted-foreground transition hover:bg-background hover:text-foreground"><ShieldCheck className="h-4 w-4" />{tr("Privacy and control", "الخصوصية والتحكم")}</Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
