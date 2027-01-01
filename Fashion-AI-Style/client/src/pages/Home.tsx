import { motion } from "framer-motion";
import { Link } from "wouter";
import { useTheme } from "@/hooks/useTheme";
import {
  ArrowRight, Check, ChevronDown, ExternalLink, Heart,
  Palette, ShieldCheck, ShoppingBag, Sparkles, Target,
} from "lucide-react";

const copy = {
  english: {
    eyebrow: "A more personal way to find your style",
    title: "Wear what feels",
    titleAccent: "like you.",
    description: "Discover the looks you love, shape your Style DNA, and find fashion worth making your own.",
    primary: "Build my Style DNA", secondary: "Explore the marketplace", note: "Free to explore · Preferences stay in your control",
    match: "Your style, taking shape", matchValue: "Streetwear · Minimal", matchNote: "Built around what you choose",
    sectionLabel: "A clearer point of view",
    sectionTitle: "From inspiration to your everyday.",
    sectionDescription: "A thoughtful fashion experience that brings personal discovery, useful recommendations and independent stores together.",
    discovery: "Discover your taste", discoveryText: "Choose the colors, fits and looks you want more of. Skip anything you are not sure about.",
    dna: "Shape your Style DNA", dnaText: "See your preferences in one place. Update them whenever your style changes.",
    shop: "Find your next favorite", shopStepText: "Explore pieces from independent sellers and see why a recommendation fits.",
    explore: "Start discovering", styleLabel: "FIND YOUR AESTHETIC",
    shopTitle: "Good style starts with a point of view.",
    shopDescription: "Browse a curated marketplace and look for pieces that fit your taste, your wardrobe and your budget.",
    shopCta: "Visit the marketplace", shopEyebrow: "A marketplace with personality",
    communityEyebrow: "MAKE IT YOURS",
    communityTitle: "Your style evolves. Your profile can too.",
    communityText: "Keep your preferences editable and your recommendations in your hands. Share inspiration with a fashion community when you are ready.",
    communityCta: "Explore the community", sellerCta: "Open a seller studio",
    styles: ["Minimal", "Streetwear", "Classic", "Everyday"],
    category: ["01 / Discover", "02 / Personalize", "03 / Explore"],
    featureAlt: ["A modern streetwear look", "A tailored neutral coat", "Minimal leather footwear"],
    preferenceTitle: "Picked by you.",
    preference: ["Your colors", "Your silhouettes", "Your budget"],
  },
  francais: {
    eyebrow: "Une façon plus personnelle de trouver votre style",
    title: "Portez ce qui vous",
    titleAccent: "ressemble.",
    description: "Découvrez les tenues que vous aimez, créez votre ADN de style et trouvez des pièces qui vous correspondent.",
    primary: "Créer mon ADN de style", secondary: "Explorer la boutique", note: "Découverte gratuite · Vos choix restent les vôtres",
    match: "Votre style prend forme", matchValue: "Streetwear · Minimal", matchNote: "Selon vos préférences",
    sectionLabel: "Une vision plus claire",
    sectionTitle: "De l'inspiration au quotidien.",
    sectionDescription: "Une expérience mode qui réunit découverte personnelle, recommandations utiles et boutiques indépendantes.",
    discovery: "Découvrez vos goûts", discoveryText: "Choisissez les couleurs, coupes et tenues qui vous plaisent. Ignorez ce qui ne vous inspire pas.",
    dna: "Composez votre ADN de style", dnaText: "Retrouvez vos préférences au même endroit et modifiez-les quand votre style évolue.",
    shop: "Trouvez votre prochain coup de cœur", shopStepText: "Explorez les boutiques indépendantes et découvrez pourquoi une pièce vous correspond.",
    explore: "Commencer la découverte", styleLabel: "TROUVEZ VOTRE ESTHÉTIQUE",
    shopTitle: "Un bon style commence par un regard personnel.",
    shopDescription: "Explorez une boutique sélectionnée et trouvez des pièces adaptées à vos goûts, votre dressing et votre budget.",
    shopCta: "Visiter la boutique", shopEyebrow: "Une boutique avec du caractère",
    communityEyebrow: "À VOTRE IMAGE",
    communityTitle: "Votre style évolue. Votre profil aussi.",
    communityText: "Gardez vos préférences modifiables et la maîtrise de vos recommandations. Partagez vos inspirations avec la communauté quand vous le souhaitez.",
    communityCta: "Explorer la communauté", sellerCta: "Ouvrir un espace vendeur",
    styles: ["Minimal", "Streetwear", "Classique", "Quotidien"],
    category: ["01 / Découvrir", "02 / Personnaliser", "03 / Explorer"],
    featureAlt: ["Tenue streetwear contemporaine", "Manteau neutre bien coupé", "Chaussures minimalistes"],
    preferenceTitle: "Choisi par vous.",
    preference: ["Vos couleurs", "Vos silhouettes", "Votre budget"],
  },
  arabic: {
    eyebrow: "طريقة أقرب إلى ذوقك لاكتشاف أسلوبك",
    title: "ارتدِ ما يشبه",
    titleAccent: "شخصيتك.",
    description: "اكتشف الإطلالات التي تحبها، كوّن بصمة أسلوبك، وابحث عن قطع تستحق أن تكون جزءاً من خزانة ملابسك.",
    primary: "أنشئ بصمة أسلوبي", secondary: "استكشف السوق", note: "اكتشاف مجاني · تفضيلاتك تحت تحكمك",
    match: "أسلوبك يتشكل", matchValue: "ستريت وير · بسيط", matchNote: "يعكس اختياراتك",
    sectionLabel: "رؤية أوضح لأسلوبك",
    sectionTitle: "من الإلهام إلى إطلالتك اليومية.",
    sectionDescription: "تجربة أزياء تجمع اكتشاف الذوق الشخصي والتوصيات المفيدة والمتاجر المستقلة.",
    discovery: "اكتشف ذوقك", discoveryText: "اختر الألوان والقصّات والإطلالات التي تفضلها. تخطَّ ما لم تحسم رأيك فيه.",
    dna: "كوّن بصمة أسلوبك", dnaText: "اجمع تفضيلاتك في مكان واحد وعدّلها كلما تغيّر أسلوبك.",
    shop: "اعثر على اختيارك القادم", shopStepText: "تصفح قطع البائعين المستقلين واعرف سبب توافق التوصية مع ذوقك.",
    explore: "ابدأ الاكتشاف", styleLabel: "اكتشف طابعك الخاص",
    shopTitle: "الأسلوب المميز يبدأ بذوقك.",
    shopDescription: "استكشف سوقاً منسقاً وابحث عن قطع تناسب ذوقك وخزانتك وميزانيتك.",
    shopCta: "تصفح السوق", shopEyebrow: "سوق أزياء بطابع مميز",
    communityEyebrow: "على طريقتك",
    communityTitle: "أسلوبك يتطور. وملفك يتطور معه.",
    communityText: "احتفظ بتفضيلات قابلة للتعديل وتحكم في توصياتك. وشارك إلهامك مع مجتمع الأزياء عندما ترغب.",
    communityCta: "استكشف المجتمع", sellerCta: "افتح استوديو البائع",
    styles: ["بسيط", "ستريت وير", "كلاسيكي", "يومي"],
    category: ["01 / اكتشف", "02 / خصّص", "03 / استكشف"],
    featureAlt: ["إطلالة ستريت وير عصرية", "معطف أنيق بألوان هادئة", "حذاء جلدي بتصميم بسيط"],
    preferenceTitle: "اختياراتك أنت.",
    preference: ["ألوانك", "قصّاتك", "ميزانيتك"],
  },
  chinese: {
    eyebrow: "更懂你的个人风格探索方式",
    title: "穿出真正的",
    titleAccent: "自己。",
    description: "发现你喜欢的造型，建立个人风格档案，找到值得加入衣橱的时尚单品。",
    primary: "创建我的风格档案", secondary: "探索时尚商城", note: "免费探索 · 偏好由你掌控",
    match: "你的风格正在成形", matchValue: "街头 · 简约", matchNote: "根据你的选择打造",
    sectionLabel: "更清晰的个人审美",
    sectionTitle: "从灵感到日常穿搭。",
    sectionDescription: "一个结合个性化探索、实用推荐和独立商店的时尚体验。",
    discovery: "发现你的喜好", discoveryText: "选择喜欢的颜色、版型和造型。不确定时可以跳过。",
    dna: "打造个人风格档案", dnaText: "集中查看你的偏好，并随时根据风格变化进行调整。",
    shop: "发现下一件心仪单品", shopStepText: "探索独立卖家的商品，了解推荐为何适合你的风格。",
    explore: "开始探索", styleLabel: "发现你的美学风格",
    shopTitle: "好品味，从了解自己开始。",
    shopDescription: "浏览精选商城，寻找符合喜好、衣橱和预算的单品。",
    shopCta: "前往商城", shopEyebrow: "风格鲜明的时尚商城",
    communityEyebrow: "由你定义",
    communityTitle: "你的风格在变，档案也可以更新。",
    communityText: "随时编辑偏好并掌控推荐。准备好时，和时尚社区分享灵感。",
    communityCta: "探索社区", sellerCta: "开设卖家工作室",
    styles: ["简约", "街头", "经典", "日常"],
    category: ["01 / 发现", "02 / 个性化", "03 / 探索"],
    featureAlt: ["现代街头穿搭", "剪裁利落的中性色大衣", "简约皮鞋"],
    preferenceTitle: "由你选择。",
    preference: ["喜欢的颜色", "偏爱的版型", "购物预算"],
  },
  espane: {
    eyebrow: "Una forma más personal de encontrar tu estilo",
    title: "Viste como",
    titleAccent: "eres tú.",
    description: "Descubre los looks que te gustan, crea tu ADN de estilo y encuentra prendas que quieras hacer tuyas.",
    primary: "Crear mi ADN de estilo", secondary: "Explorar la tienda", note: "Descubre gratis · Tú controlas tus preferencias",
    match: "Tu estilo va tomando forma", matchValue: "Urbano · Minimal", matchNote: "Hecho a partir de tus elecciones",
    sectionLabel: "Una visión más clara",
    sectionTitle: "De la inspiración a tu día a día.",
    sectionDescription: "Una experiencia de moda que reúne descubrimiento personal, recomendaciones útiles y tiendas independientes.",
    discovery: "Descubre tus gustos", discoveryText: "Elige los colores, cortes y looks que te gustan. Puedes saltar lo que aún no sabes.",
    dna: "Crea tu ADN de estilo", dnaText: "Reúne tus preferencias y cámbialas cuando evolucione tu estilo.",
    shop: "Encuentra tu próxima prenda favorita", shopStepText: "Explora tiendas independientes y descubre por qué una recomendación encaja contigo.",
    explore: "Empieza a descubrir", styleLabel: "ENCUENTRA TU ESTÉTICA",
    shopTitle: "El buen estilo empieza con una mirada propia.",
    shopDescription: "Explora una tienda seleccionada y encuentra prendas para tus gustos, tu armario y tu presupuesto.",
    shopCta: "Visitar la tienda", shopEyebrow: "Una tienda con personalidad",
    communityEyebrow: "HAZLO TUYO",
    communityTitle: "Tu estilo evoluciona. Tu perfil también.",
    communityText: "Edita tus preferencias y controla tus recomendaciones. Comparte inspiración con la comunidad cuando quieras.",
    communityCta: "Explorar la comunidad", sellerCta: "Abrir el espacio de vendedor",
    styles: ["Minimal", "Urbano", "Clásico", "Diario"],
    category: ["01 / Descubre", "02 / Personaliza", "03 / Explora"],
    featureAlt: ["Look urbano contemporáneo", "Abrigo neutro de corte cuidado", "Calzado de cuero minimalista"],
    preferenceTitle: "Elegido por ti.",
    preference: ["Tus colores", "Tus siluetas", "Tu presupuesto"],
  },
} as const;

const images = [
  "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=700&q=82",
  "https://images.unsplash.com/photo-1539533113208-f6df8cc8b543?auto=format&fit=crop&w=700&q=82",
  "https://images.unsplash.com/photo-1533867617858-e7b97e060509?auto=format&fit=crop&w=700&q=82",
];

export default function Home() {
  const language = useTheme().language;
  const ar = language === "arabic";
  const t = copy[language] || copy.english;
  const arrow = ar ? "rotate-180" : "";

  return <main dir={ar ? "rtl" : "ltr"} className="overflow-hidden bg-background text-foreground">
    <section className="relative isolate px-4 pb-16 pt-12 sm:px-6 sm:pb-24 lg:px-8 lg:pb-28 lg:pt-16">
      <div aria-hidden="true" className="pointer-events-none absolute -top-20 start-1/4 -z-10 h-[32rem] w-[32rem] rounded-full bg-purple-700/15 blur-[130px]" />
      <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[1fr_0.92fr] lg:gap-20">
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55 }} className="max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-purple-400/25 bg-purple-500/[0.08] px-3.5 py-2 text-xs font-semibold tracking-wide text-purple-300">
              <Sparkles className="h-3.5 w-3.5" />{t.eyebrow}
          </span>
          <h1 className="mt-7 max-w-3xl text-5xl font-extrabold leading-[1.02] tracking-[-0.045em] sm:text-6xl lg:text-[5.15rem]">
            {t.title} <span className="text-gradient">{t.titleAccent}</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-muted-foreground sm:text-xl">{t.description}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/profile/setup" className="group inline-flex min-h-13 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 px-6 py-3.5 font-bold text-white shadow-lg shadow-purple-950/25 transition hover:-translate-y-0.5 hover:from-purple-500 hover:to-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-purple-400">
              <Sparkles className="h-4 w-4" />{t.primary}<ArrowRight className={"h-4 w-4 transition-transform group-hover:translate-x-1 " + arrow} />
            </Link>
            <Link href="/marketplace" className="inline-flex min-h-13 items-center justify-center gap-2 rounded-xl border border-border bg-card/50 px-6 py-3.5 font-semibold transition hover:border-purple-400/40 hover:bg-card focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-purple-400">
              {t.secondary}<ExternalLink className="h-4 w-4" />
            </Link>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">{t.note}</p>
          <div className="mt-10 flex flex-wrap gap-x-6 gap-y-3 border-t border-border/70 pt-5 text-sm text-muted-foreground">
            {[<><Check className="h-4 w-4 text-purple-400" />{t.preference[0]}</>,
              <><Check className="h-4 w-4 text-purple-400" />{t.preference[1]}</>,
              <><Check className="h-4 w-4 text-purple-400" />{t.preference[2]}</>].map((item, i) =>
              <span key={i} className="inline-flex items-center gap-2">{item}</span>)}
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.65, delay: 0.08 }} className="relative mx-auto w-full max-w-[35rem] lg:max-w-none">
          <div aria-hidden="true" className="absolute -inset-5 rounded-[2.5rem] bg-gradient-to-tr from-purple-600/15 via-transparent to-indigo-400/10 blur-xl" />
          <div className="relative overflow-hidden rounded-[1.8rem] border border-white/10 bg-[#17151a] p-2 shadow-2xl shadow-black/30 sm:p-3">
            <div className="relative aspect-[0.95] overflow-hidden rounded-[1.35rem] bg-zinc-800 sm:aspect-[1.08]">
              <img src="https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1200&q=88"
                alt={ar ? "إطلالة عصرية تعبّر عن أسلوب شخصي" : "An expressive modern fashion look"}
                fetchPriority="high" onError={e => { e.currentTarget.style.visibility = "hidden"; }}
                className="absolute inset-0 h-full w-full object-cover object-center" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/5 to-black/10" />
              <div className="absolute inset-x-5 bottom-5 sm:inset-x-7 sm:bottom-7">
                <p className="text-[10px] font-bold tracking-[0.24em] text-white/70">{t.styleLabel}</p>
                <div className="mt-3 flex flex-wrap gap-2">{t.styles.map((style, i) =>
                  <span key={style} className={"rounded-full border px-3 py-1.5 text-xs font-medium backdrop-blur-md " +
                    (i === 0 ? "border-white/40 bg-white/15 text-white" : "border-white/15 bg-black/25 text-white/85")}>{style}</span>)}</div>
              </div>
            </div>
            <div className="absolute end-4 top-4 max-w-[15rem] rounded-2xl border border-white/10 bg-[#17151a]/90 p-4 shadow-xl backdrop-blur-xl sm:end-6 sm:top-6">
              <div className="flex items-center gap-2 text-xs font-semibold text-purple-300"><Sparkles className="h-3.5 w-3.5" />{t.match}</div>
              <p className="mt-2 text-sm font-bold text-white">{t.matchValue}</p>
              <p className="mt-1 text-[11px] text-white/55">{t.matchNote}</p>
            </div>
          </div>
        </motion.div>
      </div>
      <a href="#experience" className="mx-auto mt-12 flex w-fit items-center gap-2 text-xs font-medium text-muted-foreground transition hover:text-foreground">
        {t.category[0]}<ChevronDown className="h-3.5 w-3.5" />
      </a>
    </section>

    <section id="experience" className="border-y border-border/70 bg-card/35 px-4 py-20 sm:px-6 sm:py-24 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-purple-400">{t.sectionLabel}</p>
          <h2 className="mt-4 text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-5xl">{t.sectionTitle}</h2>
          <p className="mt-4 max-w-xl leading-7 text-muted-foreground">{t.sectionDescription}</p>
        </div>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {[
            { icon: Target, title: t.discovery, description: t.discoveryText, image: images[0], label: t.category[0] },
            { icon: Palette, title: t.dna, description: t.dnaText, image: images[1], label: t.category[1] },
            { icon: ShoppingBag, title: t.shop, description: t.shopStepText, image: images[2], label: t.category[2] },
          ].map(({ icon: Icon, title, description, image, label }, i) =>
            <motion.article key={title} initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.4, delay: i * 0.08 }}
              className="group overflow-hidden rounded-2xl border border-border bg-background transition duration-300 hover:-translate-y-1 hover:border-purple-400/30 hover:shadow-xl hover:shadow-purple-950/10">
              <div className="relative aspect-[1.65] overflow-hidden bg-muted">
                <img src={image} alt={t.featureAlt[i]} loading="lazy" onError={e => { e.currentTarget.style.visibility = "hidden"; }}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.035]" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                <span className="absolute bottom-3 start-4 text-[10px] font-bold tracking-[0.18em] text-white/85">{label}</span>
              </div>
              <div className="p-5 sm:p-6">
                <span className="mb-4 grid h-10 w-10 place-items-center rounded-xl border border-purple-400/20 bg-purple-500/10 text-purple-300"><Icon className="h-5 w-5" /></span>
                <h3 className="text-xl font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
              </div>
            </motion.article>)}
        </div>
      </div>
    </section>

    <section className="px-4 py-20 sm:px-6 sm:py-24 lg:px-8">
      <div className="mx-auto grid max-w-7xl items-center gap-10 overflow-hidden rounded-[1.8rem] border border-border bg-gradient-to-br from-card via-card to-purple-950/30 p-6 sm:p-10 lg:grid-cols-[1fr_0.82fr] lg:p-14">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-purple-400/20 bg-purple-500/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-purple-300">
            <ShoppingBag className="h-3.5 w-3.5" />{t.shopEyebrow}</span>
          <h2 className="mt-5 max-w-xl text-3xl font-bold leading-tight sm:text-4xl">{t.shopTitle}</h2>
          <p className="mt-4 max-w-lg leading-7 text-muted-foreground">{t.shopDescription}</p>
          <Link href="/marketplace" className="mt-7 inline-flex items-center gap-2 rounded-xl bg-foreground px-5 py-3 font-semibold text-background transition hover:opacity-85">
            {t.shopCta}<ArrowRight className={"h-4 w-4 " + arrow} /></Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          {images.map((image, i) => <Link key={image} href="/marketplace"
            className={"group relative overflow-hidden rounded-2xl bg-muted " + (i === 0 ? "col-span-2 aspect-[2.05]" : "aspect-[0.92]")}>
            <img src={image} alt={t.featureAlt[i]} loading="lazy" onError={e => { e.currentTarget.style.visibility = "hidden"; }}
              className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]" />
            <span className="absolute inset-0 bg-gradient-to-t from-black/55 to-transparent" />
            {i === 0 && <span className="absolute bottom-4 start-4 inline-flex items-center gap-2 text-xs font-semibold text-white"><Heart className="h-3.5 w-3.5" />{t.preferenceTitle}</span>}
          </Link>)}
        </div>
      </div>
    </section>

    <section className="px-4 pb-20 sm:px-6 sm:pb-24 lg:px-8">
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[1.8rem] border border-purple-400/20 bg-[#111014] p-7 sm:p-10 lg:p-14">
        <div aria-hidden="true" className="pointer-events-none absolute -end-24 -top-36 h-96 w-96 rounded-full bg-purple-600/15 blur-[90px]" />
        <div className="relative flex flex-col gap-7 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.24em] text-purple-300"><ShieldCheck className="h-4 w-4" />{t.communityEyebrow}</span>
            <h2 className="mt-4 text-3xl font-bold leading-tight sm:text-4xl">{t.communityTitle}</h2>
            <p className="mt-4 max-w-xl leading-7 text-white/60">{t.communityText}</p>
          </div>
          <div className="flex shrink-0 flex-col gap-3 sm:flex-row lg:flex-col">
            <Link href="/social" className="inline-flex items-center justify-center gap-2 rounded-xl bg-purple-600 px-5 py-3 font-semibold text-white transition hover:bg-purple-500">
              {t.communityCta}<ExternalLink className="h-4 w-4" /></Link>
            <Link href="/seller" className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 px-5 py-3 text-sm font-medium text-white/80 transition hover:bg-white/5">
              {t.sellerCta}</Link>
          </div>
        </div>
      </div>
    </section>
  </main>;
}
