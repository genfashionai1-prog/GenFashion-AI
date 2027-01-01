import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  Sparkles,
  ChevronRight,
  Tag,
  ArrowLeft,
  CheckCircle2,
  TrendingUp,
  MessageSquare,
  User,
  Palette,
} from "lucide-react";
import { auth } from "@/lib/firebase";
import { authFetch } from "@/lib/auth-fetch";
import { useTranslation } from "@/hooks/useTranslation";
import { useTheme } from "@/hooks/useTheme";
import { translateOption } from "@/lib/i18n";

interface ColorItem {
  name: string;
  hex: string;
}

interface StyleDNA {
  primaryStyle: string;
  confidence: number;
  undertone?: string;
  bodyType?: string;
  budget?: string;
  lifestyle?: string;
  styleMix: Record<string, number>;
  personality: string[];
  favoriteColors: (string | ColorItem)[];
  recommendedItems: string[];
}

// ── Localized Helpers for dynamic analysis text ──
const LOCALIZED_ADVICE: Record<string, any> = {
  english: {
    bodyAdvice: {
      "Slim/Straight": "add structure through layering and textured fabrics",
      "Athletic/Muscular": "balance proportions with well-fitted pieces that highlight your build",
      "Curvy/Hourglass": "embrace your silhouette with wrap styles and defined waistlines",
      "Broad/Sturdy": "create streamlined looks with vertical lines and monochrome palettes",
      "Petite": "elongate your frame with high-waisted fits and proportional accessories",
      "Tall/Long": "play with proportions using cropped layers and bold statement pieces",
    },
    undertoneDesc: {
      warm: "warm-toned colors like golds, corals, and earth tones",
      cool: "cool-toned shades like silvers, blues, and jewel tones",
      neutral: "a versatile range of both warm and cool shades",
    },
    lifestyleDesc: {
      "Corporate/Office": "professional environments",
      "Remote Worker": "comfort-first daily wear",
      "Creative Studio": "creative self-expression",
      "Always on the go": "versatile on-the-go looks",
      "Student": "campus-ready versatility",
      "Nightlife/Events": "evening and event styling",
    },
    budgetLabels: {
      budget: "Accessible",
      "mid-range": "Contemporary",
      luxury: "Investment",
    },
    and: "and",
    traits: {
      Creative: "Creative", Confident: "Confident", Trendsetter: "Trendsetter", Refined: "Refined", Intentional: "Intentional", Timeless: "Timeless", Sophisticated: "Sophisticated", "Detail-Oriented": "Detail-Oriented", Polished: "Polished", Easygoing: "Easygoing", Authentic: "Authentique", Versatile: "Versatile", Unique: "Unique", Professional: "Professional", Practical: "Practical", Artistic: "Artistic", Dynamic: "Dynamic", Adaptable: "Adaptable", Glamorous: "Glamorous"
    },
    summaryPattern: (personality: string, topStyles: string, lifestyle: string, undertone: string, bodyType: string, bodyAdvice: string) =>
      `Your style profile reveals a ${personality} personality that gravitates toward ${topStyles} aesthetics. Optimized for ${lifestyle}, your wardrobe works best with ${undertone} that complement your ${bodyType} undertone. With a ${bodyType} frame, we recommend silhouettes that ${bodyAdvice}.`,
  },
  francais: {
    bodyAdvice: {
      "Slim/Straight": "ajouter de la structure avec des superpositions et des tissus texturés",
      "Athletic/Muscular": "équilibrer les proportions avec des pièces bien ajustées qui mettent en valeur votre carrure",
      "Curvy/Hourglass": "adopter des coupes portefeuilles et des tailles marquées",
      "Broad/Sturdy": "créer des looks épurés avec des lignes verticales et des palettes monochromes",
      "Petite": "allonger votre silhouette avec des tailles hautes et des accessoires proportionnels",
      "Tall/Long": "jouer sur les proportions avec des pièces courtes et des coupes affirmées",
    },
    undertoneDesc: {
      warm: "des tons chauds comme les dorés, coraux et tons terre",
      cool: "des tons froids comme l'argenté, le bleu et les tons bijoux",
      neutral: "une gamme polyvalente de tons chauds et froids",
    },
    lifestyleDesc: {
      "Corporate/Office": "les environnements professionnels",
      "Remote Worker": "les tenues confortables de tous les jours",
      "Creative Studio": "l'expression créative de soi",
      "Always on the go": "les looks polyvalents pour le voyage",
      "Student": "la polyvalence universitaire",
      "Nightlife/Events": "le style de soirée et d'événement",
    },
    budgetLabels: {
      budget: "Accessible",
      "mid-range": "Contemporain",
      luxury: "Investissement",
    },
    and: "et",
    traits: {
      Creative: "Créatif", Confident: "Confiant", Trendsetter: "Novateur", Refined: "Raffiné", Intentional: "Intentionnel", Timeless: "Intemporel", Sophisticated: "Sophistiqué", "Detail-Oriented": "Soucieux des détails", Polished: "Soigné", Easygoing: "Décontracté", Authentic: "Authentique", Versatile: "Polyvalent", Unique: "Unique", Professional: "Professionnel", Practical: "Pratique", Artistic: "Artistique", Dynamic: "Dynamique", Adaptable: "Adaptable", Glamour: "Glamour"
    },
    summaryPattern: (personality: string, topStyles: string, lifestyle: string, undertone: string, bodyType: string, bodyAdvice: string) =>
      `Votre profil de style révèle une personnalité ${personality} qui s'oriente vers des esthétiques ${topStyles}. Optimisée pour ${lifestyle}, votre garde-robe fonctionne mieux avec ${undertone} qui complètent votre sous-ton de peau ${bodyType}. Avec une silhouette ${bodyType}, nous recommandons des coupes qui permettent d'${bodyAdvice}.`,
  },
  arabic: {
    bodyAdvice: {
      "Slim/Straight": "إضافة هيكل للمظهر عبر طبقات متعددة وأقمشة محبوكة",
      "Athletic/Muscular": "موازنة النسب بقطع ملائمة تبرز بنيتك الرياضية",
      "Curvy/Hourglass": "إبراز قوامك بقصات ملفوفة وتحديد الخصر",
      "Broad/Sturdy": "إنشاء مظهر انسيابي بخطوط رأسية وألوان أحادية",
      "Petite": "إطالة قامتك بقصات عالية الخصر وإكسسوارات متناسبة",
      "Tall/Long": "اللعب بالنسب باستخدام طبقات قصيرة وقطع جريئة ومميزة",
    },
    undertoneDesc: {
      warm: "الألوان دافئة النغمة مثل الذهبي والمرجاني والألوان الترابية",
      cool: "الظلال باردة النغمة مثل الفضي والأزرق وألوان الأحجار الكريمة",
      neutral: "مجموعة متنوعة من الظلال الدافئة والباردة معاً",
    },
    lifestyleDesc: {
      "Corporate/Office": "بيئات العمل الاحترافية",
      "Remote Worker": "ملابس يومية مريحة للغاية للعمل عن بعد",
      "Creative Studio": "التعبير الإبداعي عن الذات",
      "Always on the go": "إطلالات مرنة وعملية للحركة الدائمة",
      "Student": "إطلالات مرنة ومريحة للحرم الجامعي",
      "Nightlife/Events": "تنسيقات مميزة للسهرات والمناسبات",
    },
    budgetLabels: {
      budget: "ميسور",
      "mid-range": "معاصر",
      luxury: "استثماري",
    },
    and: "و",
    traits: {
      Creative: "مبدع", Confident: "واثق", Trendsetter: "مبتكر صيحات", Refined: "منمق", Intentional: "هادف", Timeless: "خالد", Sophisticated: "راقي", "Detail-Oriented": "مهتم بالتفاصيل", Polished: "مصقول", Easygoing: "سهل المعاملة", Authentic: "أصيل", Versatile: "متعدد الاستخدامات", Unique: "فريد", Professional: "احترافي", Practical: "عملي", Artistic: "فني", Dynamic: "حركي", Adaptable: "مرن", Glamorous: "ساحر"
    },
    summaryPattern: (personality: string, topStyles: string, lifestyle: string, undertone: string, bodyType: string, bodyAdvice: string) =>
      `يكشف ملف أسلوبك عن شخصية ${personality} تميل نحو جماليات ${topStyles}. خزانة ملابسك المحسّنة لـ ${lifestyle} تعمل بشكل أفضل مع ${undertone} التي تكمل لون بشرتك الأساسي ${bodyType}. مع قوام ${bodyType}، نوصي بالقصات التي تساعد على ${bodyAdvice}.`,
  },
  chinese: {
    bodyAdvice: {
      "Slim/Straight": "通过叠穿和质感面料增加层次结构感",
      "Athletic/Muscular": "用贴合身型的款式平衡比例，突显身材优势",
      "Curvy/Hourglass": "选择围裹式设计和高腰线来展现沙漏型身材",
      "Broad/Sturdy": "利用垂直线条与纯色搭配塑造流线型外观",
      "Petite": "利用高腰版型和比例适中的配饰拉长身型",
      "Tall/Long": "尝试短款叠穿和大胆单品来丰富视觉比例",
    },
    undertoneDesc: {
      warm: "暖色调，例如金色、珊瑚橘和大地色系",
      cool: "冷色调，例如银色、蓝色和宝石色系",
      neutral: "兼顾暖色与冷色的多样化色系",
    },
    lifestyleDesc: {
      "Corporate/Office": "职业办公环境",
      "Remote Worker": "舒适第一的日常居家穿着",
      "Creative Studio": "展现创意的自我表达风格",
      "Always on the go": "适合经常外出的多功能百搭造型",
      "Student": "活力满满的校园休闲风",
      "Nightlife/Events": "华丽瞩目的晚宴派对造型",
    },
    budgetLabels: {
      budget: "平价",
      "mid-range": "中档",
      luxury: "投资",
    },
    and: "和",
    traits: {
      Creative: "有创意", Confident: "自信", Trendsetter: "潮流引领者", Refined: "精致", Intentional: "有心", Timeless: "永恒经典", Sophisticated: "讲究/高雅", "Detail-Oriented": "注重细节", Polished: "得体/完美", Easygoing: "随和", Authentic: "真实", Versatile: "百搭", Unique: "独特", Professional: "职业", Practical: "实用", Artistic: "艺术感", Dynamic: "充满活力", Adaptable: "适应力强", Glamorous: "富有魅力"
    },
    summaryPattern: (personality: string, topStyles: string, lifestyle: string, undertone: string, bodyType: string, bodyAdvice: string) =>
      `你的风格档案显示出${personality}的时尚个性，更偏爱${topStyles}审美。专为${lifestyle}打造，你的衣橱最适合搭配能衬托你${bodyType}肤色底调的${undertone}。对于${bodyType}体型，我们推荐能${bodyAdvice}的轮廓。`,
  },
  espane: {
    bodyAdvice: {
      "Slim/Straight": "añadir estructura mediante superposiciones y telas texturizadas",
      "Athletic/Muscular": "equilibrar proporciones con prendas entalladas que resalten tu físico",
      "Curvy/Hourglass": "realzar tu silueta con estilos cruzados y cinturas marcadas",
      "Broad/Sturdy": "crear looks estilizados con líneas verticales y paletas monocromáticas",
      "Petite": "alargar tu figura con cortes de tiro alto y accesorios proporcionados",
      "Tall/Long": "jugar con proporciones usando capas cropped y prendas de declaración audaces",
    },
    undertoneDesc: {
      warm: "tonos cálidos como el oro, el coral y los tonos tierra",
      cool: "tonos fríos como la plata, el azul y los tonos joya",
      neutral: "una gama versátil de tonos cálidos y fríos",
    },
    lifestyleDesc: {
      "Corporate/Office": "entornos profesionales",
      "Remote Worker": "ropa diaria cómoda para el teletrabajo",
      "Creative Studio": "autoexpresión creativa",
      "Always on the go": "looks versátiles para estar siempre en movimiento",
      "Student": "versatilidad lista para el campus universitario",
      "Nightlife/Events": "estilo de noche y eventos de etiqueta",
    },
    budgetLabels: {
      budget: "Accesible",
      "mid-range": "Contemporáneo",
      luxury: "Inversión",
    },
    and: "y",
    traits: {
      Creative: "Creativo", Confident: "Seguro", Trendsetter: "Creador de tendencias", Refined: "Refinado", Intentional: "Intencional", Timeless: "Atemporal", Sophisticated: "Sofisticado", "Detail-Oriented": "Detallista", Polished: "Pulido", Easygoing: "Relajado", Authentic: "Auténtico", Versatile: "Versátil", Unique: "Único", Professional: "Profesional", Practical: "Práctico", Artistic: "Artístico", Dynamic: "Dinámico", Adaptable: "Adaptable", Glamorous: "Glamuroso"
    },
    summaryPattern: (personality: string, topStyles: string, lifestyle: string, undertone: string, bodyType: string, bodyAdvice: string) =>
      `Tu perfil de estilo revela una personalidad ${personality} que se inclina hacia las estéticas ${topStyles}. Optimizado para ${lifestyle}, tu armario funciona mejor con ${undertone} que complementan tu subtono de piel ${bodyType}. Con una silueta ${bodyType}, recomendamos prendas que ayuden a ${bodyAdvice}.`,
  },
};

function buildAISummary(dna: StyleDNA, lang: string): string {
  const langAdvice = LOCALIZED_ADVICE[lang] || LOCALIZED_ADVICE["english"];
  const traits = langAdvice.traits || {};
  const translatedTraits = dna.personality.slice(0, 3).map(p => traits[p] || p);
  const personalityDesc = translatedTraits.join(", ");

  const topStyles = Object.entries(dna.styleMix)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([s]) => translateOption(lang as any, 'fashionTaste', s));

  const lifestyleKey = dna.lifestyle || "";
  const lifestyleDesc = langAdvice.lifestyleDesc[lifestyleKey] || lifestyleKey;

  const undertoneKey = dna.undertone || "";
  const undertoneDesc = langAdvice.undertoneDesc[undertoneKey] || undertoneKey;

  const bodyTypeKey = dna.bodyType || "";
  const bodyAdvice = langAdvice.bodyAdvice[bodyTypeKey] || bodyTypeKey;

  const translatedBodyType = translateOption(lang as any, 'bodyType', bodyTypeKey);

  return langAdvice.summaryPattern(
    personalityDesc,
    topStyles.join(lang === 'arabic' ? ' و ' : (lang === 'chinese' ? ' 和 ' : ` ${langAdvice.and} `)),
    lifestyleDesc,
    undertoneDesc,
    translatedBodyType,
    bodyAdvice
  );
}

function getColorDisplay(color: string | ColorItem): { name: string; hex: string } {
  if (typeof color === "string") {
    return { name: color, hex: color.toLowerCase() };
  }
  return color;
}

export default function Results() {
  const [, setLocation] = useLocation();
  const { language } = useTheme();
  const t = useTranslation();
  const [styleDNA, setStyleDNA] = useState<StyleDNA | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchResults() {
      try {
        await auth.authStateReady();
        const user = auth.currentUser;
        if (user) {
          const response = await authFetch("/api/me/experience/quiz-result");
          const data = response.ok ? await response.json() : null;
          if (data?.result) {
            setStyleDNA(data.result);
          } else {
            loadGuestData();
          }
        } else {
          loadGuestData();
        }
      } catch (err) {
        console.error("Failed to load results", err);
        loadGuestData();
      } finally {
        setLoading(false);
      }
    }

    function loadGuestData() {
      const guestData = localStorage.getItem("guest_styleDNA");
      if (guestData) {
        setStyleDNA(JSON.parse(guestData).styleDNA);
      }
    }

    fetchResults();
  }, []);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-purple-500 border-t-transparent" />
          <p className="text-muted-foreground animate-pulse">{t.results.loading}</p>
        </div>
      </div>
    );
  }

  if (!styleDNA) {
    return (
      <div className="flex h-screen flex-col items-center justify-center text-center px-4">
        <h1 className="text-3xl font-bold mb-4">{t.results.noResultsTitle}</h1>
        <p className="text-muted-foreground mb-8">{t.results.noResultsDesc}</p>
        <Button onClick={() => setLocation("/quiz")}>{t.results.takeQuiz}</Button>
      </div>
    );
  }

  const handleGenerateDesigns = () => {
    setLocation("/generate");
  };

  const aiSummary = buildAISummary(styleDNA, language);
  const outfitSlots = [
    { label: t.results.top, item: styleDNA.recommendedItems[0] },
    { label: t.results.bottom, item: styleDNA.recommendedItems[1] },
    { label: t.results.footwear, item: styleDNA.recommendedItems[2] },
    { label: t.results.accessory, item: styleDNA.recommendedItems[3] },
  ].filter((s) => s.item);

  return (
    <div className="min-h-screen bg-[#050505] text-white pb-20">
      {/* 🎨 Hero Section */}
      <section className="pt-24 pb-12 px-6 flex flex-col items-center text-center relative overflow-hidden">
        {/* Background Gradients */}
        <div className="absolute top-0 inset-x-0 h-64 bg-gradient-to-b from-purple-900/20 to-transparent pointer-events-none" />
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-purple-600/10 rounded-full blur-[100px] pointer-events-none" />
        
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="z-10"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-sm mb-6">
            <Sparkles className="w-4 h-4 text-purple-400" />
            <span className="text-gray-300">{t.results.analysisBadge}</span>
          </div>
          
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight mb-4">
            {t.results.title}
          </h1>
          <p className="text-gray-400 max-w-xl mx-auto mb-10">
            {t.results.subtitle}
          </p>

          <Card className="bg-gradient-to-br from-white/10 to-white/5 border-white/10 w-full max-w-md mx-auto backdrop-blur-xl">
            <CardContent className="p-8">
              <div className="text-5xl mb-4">🖤</div>
              <h2 className="text-3xl font-bold uppercase tracking-widest mb-2 text-white">
                {translateOption(language, 'fashionTaste', styleDNA.primaryStyle)}
              </h2>
              <div className="flex items-center justify-center gap-2 text-purple-300 font-medium">
                <CheckCircle2 className="w-5 h-5" />
                <span>{styleDNA.confidence}% {t.results.match}</span>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </section>

      <div className="max-w-4xl mx-auto px-6 grid gap-8 md:grid-cols-2">
        {/* 📈 Style Breakdown */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="bg-white/5 border-white/10 h-full">
            <CardContent className="p-6">
              <h3 className="text-xl font-semibold mb-6 flex items-center gap-2 text-white">
                <TrendingUp className="w-5 h-5 text-purple-400" />
                {t.results.styleBreakdown}
              </h3>
              <div className="space-y-5">
                {Object.entries(styleDNA.styleMix).sort((a,b) => b[1]-a[1]).map(([style, percentage]) => (
                  <div key={style}>
                    <div className="flex justify-between text-sm mb-2 text-gray-300">
                      <span className="capitalize">{translateOption(language, 'fashionTaste', style)}</span>
                      <span className="font-medium">{percentage}%</span>
                    </div>
                    <Progress value={percentage} className="h-2 bg-white/10 [&>div]:bg-purple-500" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* 🎭 Personality Analysis */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Card className="bg-white/5 border-white/10 h-full">
            <CardContent className="p-6">
              <h3 className="text-xl font-semibold mb-6 flex items-center gap-2 text-white">
                <Sparkles className="w-5 h-5 text-indigo-400" />
                {t.results.fashionPersonality}
              </h3>
              <div className="space-y-4">
                {styleDNA.personality.map((trait) => (
                  <div key={trait} className="flex items-center gap-3 p-3 rounded-lg bg-white/5 border border-white/5">
                    <div className="h-6 w-6 rounded-full bg-indigo-500/20 flex items-center justify-center">
                      <CheckCircle2 className="w-4 h-4 text-indigo-400" />
                    </div>
                    <span className="text-gray-200">{LOCALIZED_ADVICE[language]?.traits?.[trait] || trait}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* 👤 Your Profile – Body Type, Undertone, Lifestyle, Budget */}
        {(styleDNA.bodyType || styleDNA.undertone || styleDNA.lifestyle || styleDNA.budget) && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
            className="md:col-span-2"
          >
            <Card className="bg-white/5 border-white/10">
              <CardContent className="p-6">
                <h3 className="text-xl font-semibold mb-6 flex items-center gap-2 text-white">
                  <User className="w-5 h-5 text-emerald-400" />
                  {t.results.yourProfile}
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {styleDNA.bodyType && (
                    <div className="p-4 rounded-xl bg-black/40 border border-white/5 text-center">
                      <span className="text-xs text-gray-500 block mb-1.5 uppercase tracking-wider">{t.results.bodyType}</span>
                      <span className="text-gray-200 font-medium">{translateOption(language, 'bodyType', styleDNA.bodyType)}</span>
                    </div>
                  )}
                  {styleDNA.undertone && (
                    <div className="p-4 rounded-xl bg-black/40 border border-white/5 text-center">
                      <span className="text-xs text-gray-500 block mb-1.5 uppercase tracking-wider">{t.results.undertone}</span>
                      <span className="text-gray-200 font-medium capitalize">{translateOption(language, 'colors', styleDNA.undertone)}</span>
                    </div>
                  )}
                  {styleDNA.lifestyle && (
                    <div className="p-4 rounded-xl bg-black/40 border border-white/5 text-center">
                      <span className="text-xs text-gray-500 block mb-1.5 uppercase tracking-wider">{t.results.lifestyle}</span>
                      <span className="text-gray-200 font-medium">{translateOption(language, 'lifestyle', styleDNA.lifestyle)}</span>
                    </div>
                  )}
                  {styleDNA.budget && (
                    <div className="p-4 rounded-xl bg-black/40 border border-white/5 text-center">
                      <span className="text-xs text-gray-500 block mb-1.5 uppercase tracking-wider">{t.results.budgetTier}</span>
                      <span className="text-gray-200 font-medium">{LOCALIZED_ADVICE[language]?.budgetLabels?.[styleDNA.budget] || styleDNA.budget}</span>
                    </div>
                  )}
                </div>
                {styleDNA.bodyType && LOCALIZED_ADVICE[language]?.bodyAdvice?.[styleDNA.bodyType] && (
                  <div className="mt-4 p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/20">
                    <p className="text-sm text-emerald-200/80">
                      <span className="font-semibold text-emerald-300">{t.results.fitTip}:</span> {t.results.fitTipFor} {translateOption(language, 'bodyType', styleDNA.bodyType)} {t.results.fitTipTryTo} {LOCALIZED_ADVICE[language]?.bodyAdvice?.[styleDNA.bodyType]}.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* 🎨 Favorite Colors */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="md:col-span-2"
        >
          <Card className="bg-white/5 border-white/10">
            <CardContent className="p-6 flex flex-col md:flex-row items-center gap-8">
              <div className="flex-1">
                <h3 className="text-xl font-semibold mb-2 flex items-center gap-2 text-white">
                  <Palette className="w-5 h-5 text-pink-400" />
                  {t.results.recommendedPalette}
                </h3>
                <p className="text-sm text-gray-400">{t.results.paletteDesc} {translateOption(language, 'colors', styleDNA.undertone || "natural")} {t.results.paletteDescEnd}</p>
              </div>
              <div className="flex flex-wrap gap-4">
                {styleDNA.favoriteColors.map((color, i) => {
                  const { name, hex } = getColorDisplay(color);
                  return (
                    <div key={i} className="flex flex-col items-center gap-2">
                      <div 
                        className="w-12 h-12 rounded-full border border-white/20 shadow-lg"
                        style={{ backgroundColor: hex }}
                      />
                      <span className="text-xs text-gray-400 capitalize">{translateOption(language, 'colors', name)}</span>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* 🤖 AI Summary – Dynamic */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="md:col-span-2"
        >
          <Card className="bg-gradient-to-r from-purple-900/40 to-indigo-900/40 border-purple-500/30">
            <CardContent className="p-8">
              <h3 className="text-xl font-semibold mb-4 flex items-center gap-2 text-white">
                <Sparkles className="w-5 h-5 text-purple-300" />
                {t.results.aiStylistAnalysis}
              </h3>
              <p className="text-lg text-purple-100/80 leading-relaxed">
                {aiSummary}
              </p>
            </CardContent>
          </Card>
        </motion.div>

        {/* 👞 Outfit Recommendation & Actions */}
        <div className="md:col-span-2 grid gap-8 md:grid-cols-2">
          {/* Signature Outfit – Dynamic */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
          >
            <Card className="bg-white/5 border-white/10 h-full">
              <CardContent className="p-6">
                <h3 className="text-xl font-semibold mb-6 text-white">{t.results.signatureOutfit}</h3>
                <div className="space-y-4">
                  {outfitSlots.map((slot) => (
                    <div key={slot.label} className="p-4 rounded-xl bg-black/40 border border-white/5">
                      <span className="text-xs text-gray-500 block mb-1 uppercase tracking-wider">{slot.label}</span>
                      <span className="text-gray-200">{translateOption(language, 'items', slot.item)}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Quick Actions */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
            className="flex flex-col gap-4"
          >
            <Button 
              size="lg" 
              className="w-full h-16 text-lg bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 border-0"
              onClick={handleGenerateDesigns}
            >
              <Sparkles className="w-5 h-5 mr-2" />
              {t.results.generateDesigns}
            </Button>
            
            <Button 
              size="lg" 
              variant="outline" 
              className="w-full h-16 text-lg bg-white/5 border-white/10 hover:bg-white/10 text-white"
              onClick={() => setLocation("/stylist-chat")}
            >
              <MessageSquare className="w-5 h-5 mr-2" />
              {t.results.talkWithAIStylist}
            </Button>

            <div className="grid grid-cols-2 gap-4 mt-auto">
              <Button variant="secondary" className="bg-white/10 hover:bg-white/20 text-white">
                <CheckCircle2 className="w-4 h-4 mr-2" /> {t.results.report}
              </Button>
              <Button variant="secondary" className="bg-white/10 hover:bg-white/20 text-white" onClick={() => setLocation("/quiz")}>
                <ArrowLeft className="w-4 h-4 mr-2" /> {t.results.retake}
              </Button>
            </div>
          </motion.div>
        </div>

        {/* 🛒 Shopping Recommendation */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="md:col-span-2 mt-8"
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-2xl font-semibold flex items-center gap-2">
              <Tag className="w-6 h-6 text-emerald-400" />
              {t.results.suggestedPieces}
            </h3>
            <Button variant="link" className="text-purple-400" onClick={() => setLocation("/marketplace")}>{t.results.viewAll} <ChevronRight className="w-4 h-4 ml-1" /></Button>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {styleDNA.recommendedItems.map((item, i) => (
              <div key={i} className="group relative rounded-xl overflow-hidden bg-white/5 border border-white/10 aspect-square flex items-center justify-center p-4 text-center cursor-pointer hover:border-purple-500/50 transition">
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent z-10" />
                <span className="relative z-20 font-medium text-lg text-white group-hover:-translate-y-1 transition-transform">{translateOption(language, 'items', item)}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
