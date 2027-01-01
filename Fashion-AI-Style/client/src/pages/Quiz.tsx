import { authFetch } from "@/lib/auth-fetch";
import { canonicalStyle } from "@shared/style-discovery";
import { useState } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { ArrowRight, ArrowLeft, Sparkles, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { auth } from "@/lib/firebase";
import { useTranslation } from "@/hooks/useTranslation";
import { useTheme } from "@/hooks/useTheme";
import { translateOption } from "@/lib/i18n";

const quizSchema = z.object({
  personality: z.string().min(1, "Please select an option"),
  lifestyle: z.string().min(1, "Please select an option"),
  bodyType: z.string().min(1, "Please select an option"),
  undertone: z.string().min(1, "Please select an option"),
  budget: z.string().min(1, "Please select an option"),
  colorPreferences: z.array(z.string()).min(1, "Select at least one color"),
  fashionTaste: z.array(z.string()).min(1, "Select at least one style"),
  gender: z.string().min(1, "Please select an option"),
  season: z.string().min(1, "Please select an option"),
});

type QuizFormValues = z.infer<typeof quizSchema>;

// ── Style Analysis Engine ──

const TASTE_WEIGHTS: Record<string, Record<string, number>> = {
  "Minimalist":     { Minimalist: 35, Luxury: 8 },
  "Streetwear":     { Streetwear: 35, Techwear: 8 },
  "Avant-Garde":    { "Avant-Garde": 30, Luxury: 10, Techwear: 5 },
  "Classic/Preppy": { "Classic Preppy": 30, Luxury: 12 },
  "Bohemian":       { Bohemian: 30, Vintage: 12 },
  "Gorpcore":       { Techwear: 22, Streetwear: 12, Minimalist: 5 },
  "Y2K":            { Vintage: 22, Streetwear: 12, "Avant-Garde": 5 },
  "Dark Academia":  { "Classic Preppy": 18, Vintage: 18, Luxury: 8 },
  "Techwear":       { Techwear: 32, Streetwear: 8, Minimalist: 5 },
};

const PERSONALITY_WEIGHTS: Record<string, Record<string, number>> = {
  "bold and expressive":      { Streetwear: 8, "Avant-Garde": 8 },
  "calm and minimal":         { Minimalist: 12, Luxury: 5 },
  "sharp and tailored":       { Luxury: 10, "Classic Preppy": 8 },
  "relaxed and approachable": { Bohemian: 8, Streetwear: 5, Minimalist: 4 },
};

const PERSONALITY_TRAITS: Record<string, string[]> = {
  "bold and expressive":      ["Creative", "Confident", "Trendsetter"],
  "calm and minimal":         ["Refined", "Intentional", "Timeless"],
  "sharp and tailored":       ["Sophisticated", "Detail-Oriented", "Polished"],
  "relaxed and approachable": ["Easygoing", "Authentic", "Versatile"],
};

const LIFESTYLE_TRAITS: Record<string, string> = {
  "Corporate/Office": "Professional",
  "Remote Worker":    "Practical",
  "Creative Studio":  "Artistic",
  "Always on the go": "Dynamic",
  "Student":          "Adaptable",
  "Nightlife/Events": "Glamorous",
};

const COLOR_PALETTES: Record<string, { name: string; hex: string }[]> = {
  monochrome: [{ name: "Black", hex: "#1a1a1a" }, { name: "White", hex: "#f5f5f5" }, { name: "Charcoal", hex: "#36454F" }],
  neutrals:   [{ name: "Beige", hex: "#C8AD7F" }, { name: "Cream", hex: "#FFFDD0" }, { name: "Tan", hex: "#D2B48C" }],
  jewel:      [{ name: "Sapphire", hex: "#0F52BA" }, { name: "Emerald", hex: "#046307" }, { name: "Ruby", hex: "#9B111E" }],
  pastels:    [{ name: "Blush", hex: "#DE5D83" }, { name: "Lavender", hex: "#B57EDC" }, { name: "Sky Blue", hex: "#87CEEB" }],
  earth:      [{ name: "Olive", hex: "#556B2F" }, { name: "Terracotta", hex: "#CC4E24" }, { name: "Rust", hex: "#B7410E" }],
  neons:      [{ name: "Lime", hex: "#BFFF00" }, { name: "Electric Blue", hex: "#0892D0" }, { name: "Hot Pink", hex: "#FF69B4" }],
};

const UNDERTONE_COLORS: Record<string, { name: string; hex: string }[]> = {
  warm:    [{ name: "Gold", hex: "#FFD700" }, { name: "Coral", hex: "#FF6F61" }],
  cool:    [{ name: "Silver", hex: "#C0C0C0" }, { name: "Icy Blue", hex: "#A5F2F3" }],
  neutral: [{ name: "Dusty Rose", hex: "#DCAE96" }, { name: "Sage", hex: "#BCB88A" }],
};

const STYLE_ITEMS: Record<string, string[]> = {
  "Streetwear":      ["Oversized Hoodie", "Cargo Pants", "Chunky Sneakers", "Crossbody Bag"],
  "Minimalist":      ["Structured Blazer", "White Crew Tee", "Tailored Trousers", "Leather Loafers"],
  "Techwear":        ["Technical Shell Jacket", "Jogger Pants", "Trail Runners", "Utility Vest"],
  "Luxury":          ["Cashmere Knit", "Silk Shirt", "Chelsea Boots", "Statement Watch"],
  "Vintage":         ["Denim Jacket", "Corduroy Trousers", "Retro Sneakers", "Canvas Tote"],
  "Avant-Garde":     ["Deconstructed Coat", "Asymmetric Top", "Platform Boots", "Sculptural Bag"],
  "Classic Preppy":  ["Oxford Shirt", "Chinos", "Penny Loafers", "V-Neck Sweater"],
  "Bohemian":        ["Flowing Maxi Dress", "Wide-Leg Pants", "Leather Sandals", "Woven Tote"],
};

function analyzeQuizAnswers(data: QuizFormValues) {
  // 1. Compute style mix from fashion taste + personality + budget
  const weights: Record<string, number> = {};

  data.fashionTaste.forEach((taste) => {
    const tw = TASTE_WEIGHTS[taste];
    if (tw) Object.entries(tw).forEach(([k, v]) => { weights[k] = (weights[k] || 0) + v; });
  });

  const pw = PERSONALITY_WEIGHTS[data.personality];
  if (pw) Object.entries(pw).forEach(([k, v]) => { weights[k] = (weights[k] || 0) + v; });

  if (data.budget === "luxury") weights["Luxury"] = (weights["Luxury"] || 0) + 10;
  if (data.budget === "budget") weights["Streetwear"] = (weights["Streetwear"] || 0) + 5;

  const total = Object.values(weights).reduce((a, b) => a + b, 0) || 1;
  const styleMix: Record<string, number> = {};
  Object.entries(weights)
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])
    .forEach(([k, v]) => { styleMix[k] = Math.round((v / total) * 100); });

  // 2. Primary style & confidence
  const sorted = Object.entries(styleMix).sort((a, b) => b[1] - a[1]);
  const primaryStyle = sorted[0]?.[0] || "Minimalist";
  const topPct = sorted[0]?.[1] || 50;
  const completeness = [data.personality, data.lifestyle, data.bodyType, data.undertone, data.budget].filter(Boolean).length;
  const confidence = Math.min(98, Math.max(65, topPct + completeness * 2 + data.fashionTaste.length));

  // 3. Personality traits from answers
  const traits = [...(PERSONALITY_TRAITS[data.personality] || ["Unique"])];
  if (LIFESTYLE_TRAITS[data.lifestyle]) traits.push(LIFESTYLE_TRAITS[data.lifestyle]);

  // 4. Color palette from preferences + undertone
  const colors: { name: string; hex: string }[] = [];
  data.colorPreferences.forEach((pref) => {
    const c = COLOR_PALETTES[pref];
    if (c) colors.push(...c);
  });
  const utc = UNDERTONE_COLORS[data.undertone];
  if (utc) colors.push(...utc);

  const seen = new Set<string>();
  const uniqueColors = colors.filter((c) => {
    if (seen.has(c.name)) return false;
    seen.add(c.name);
    return true;
  }).slice(0, 8);

  // 5. Recommended items by primary style
  const recommendedItems = STYLE_ITEMS[primaryStyle] || STYLE_ITEMS["Minimalist"];

  return {
    styleDNA: {
      primaryStyle,
      confidence,
      undertone: data.undertone,
      bodyType: data.bodyType,
      budget: data.budget,
      lifestyle: data.lifestyle,
      gender: data.gender,
      season: data.season,
      styleMix,
      personality: traits,
      favoriteColors: uniqueColors.length > 0
        ? uniqueColors
        : [{ name: "Black", hex: "#1a1a1a" }, { name: "White", hex: "#f5f5f5" }, { name: "Gray", hex: "#808080" }],
      recommendedItems,
    },
    quizCompleted: true,
    lastAnalysis: new Date().toISOString(),
  };
}

export default function Quiz() {
  const [_, setLocation] = useLocation();
  const { toast } = useToast();
  const { language } = useTheme();
  const t = useTranslation();
  const [step, setStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const steps = [
    { id: "personality", title: t.quiz.steps[0].title },
    { id: "lifestyle", title: t.quiz.steps[1].title },
    { id: "bodyType", title: t.quiz.steps[2].title },
    { id: "taste", title: t.quiz.steps[3].title },
    { id: "identity", title: t.quiz.steps[4].title },
  ];

  const form = useForm<QuizFormValues>({
    resolver: zodResolver(quizSchema),
    defaultValues: {
      personality: "",
      lifestyle: "",
      bodyType: "",
      undertone: "",
      budget: "",
      colorPreferences: [],
      fashionTaste: [],
      gender: "",
      season: "",
    },
  });

  const onSubmit = async (data: QuizFormValues) => {
    setIsSubmitting(true);
    try {
      // Simulate AI processing delay
      await new Promise((resolve) => setTimeout(resolve, 2000));

      // Run the analysis engine on the user's answers
      const resultData = analyzeQuizAnswers(data);

      // Always save to localStorage as a fallback/immediate access
      if (!auth.currentUser) localStorage.setItem("guest_styleDNA", JSON.stringify(resultData));

      // If user is logged in, try to save to Firestore in the background
      const user = auth.currentUser;
      if (user) {
        const styles = Object.entries(resultData.styleDNA.styleMix).sort((a, b) => b[1] - a[1])
          .map(([name]) => canonicalStyle(name)).filter((v): v is string => !!v);
        if (user.emailVerified && styles.length) {
          const response = await authFetch("/api/me/experience/quiz", {
            method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ styles, result: resultData.styleDNA }),
          });
          if (!response.ok) throw Error("Could not save quiz results");
        }
      }

      toast({
        title: t.quiz.successTitle,
        description: t.quiz.successDesc,
      });
      setLocation("/results");
    } catch (err) {
      console.error(err);
      toast({
        variant: "destructive",
        title: t.quiz.errorTitle,
        description: t.quiz.errorDesc,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const nextStep = () => {
    const fieldsToValidate = {
      0: ["personality"] as const,
      1: ["lifestyle", "budget"] as const,
      2: ["bodyType", "undertone"] as const,
      3: ["colorPreferences", "fashionTaste"] as const,
      4: ["gender", "season"] as const,
    }[step];

    form.trigger(fieldsToValidate).then((isValid) => {
      if (isValid) setStep((s) => Math.min(s + 1, steps.length - 1));
    });
  };

  const prevStep = () => setStep((s) => Math.max(s - 1, 0));

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="min-h-screen bg-background text-foreground"
    >
      {/* Background glow */}
      <div className="fixed top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-purple-900/15 rounded-full blur-[120px] pointer-events-none" />

      <div className="max-w-3xl mx-auto px-4 py-16 md:py-24 relative z-10">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-12"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-background/70 px-3 py-1.5 text-sm font-medium text-purple-500 shadow-sm backdrop-blur mb-6">
            <Sparkles className="w-4 h-4" /> {t.quiz.badge}
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold leading-tight mb-3">
            {t.quiz.title}{" "}
            <span className="bg-gradient-to-r from-purple-500 to-indigo-500 bg-clip-text text-transparent">
              {t.quiz.titleHighlight}
            </span>
          </h1>
          <p className="text-lg text-muted-foreground">
            {t.quiz.subtitle}
          </p>

          {/* Progress Bar */}
          <div className="flex gap-2 mt-8">
            {steps.map((s, i) => (
              <div key={s.id} className="flex-1 flex flex-col items-center gap-1.5">
                <div className="w-full h-1.5 bg-muted rounded-full relative overflow-hidden">
                  <motion.div
                    className="absolute inset-0 bg-gradient-to-r from-purple-600 to-indigo-600 rounded-full"
                    initial={false}
                    animate={{ scaleX: i <= step ? 1 : 0 }}
                    transition={{ duration: 0.4, ease: "easeInOut" }}
                    style={{ transformOrigin: "left" }}
                  />
                </div>
                <span
                  className={`text-xs font-medium transition-colors ${
                    i <= step ? "text-purple-500" : "text-muted-foreground/50"
                  }`}
                >
                  {s.title}
                </span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Form */}
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-12">
            <AnimatePresence mode="wait">
              {/* Step 0: Personality */}
              {step === 0 && (
                <motion.div
                  key="step-0"
                  initial={{ opacity: 0, x: 40 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -40 }}
                  transition={{ duration: 0.35 }}
                >
                  <FormField
                    control={form.control}
                    name="personality"
                    render={({ field }) => (
                      <FormItem className="space-y-6">
                        <FormLabel className="text-2xl font-bold">
                          {t.quiz.personalityQuestion}
                        </FormLabel>
                        <FormControl>
                          <RadioGroup
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                            className="grid grid-cols-1 md:grid-cols-2 gap-4"
                          >
                            {[
                              {
                                value: "bold and expressive",
                                label: t.quiz.personalityOptions[0].label,
                                desc: t.quiz.personalityOptions[0].desc,
                              },
                              {
                                value: "calm and minimal",
                                label: t.quiz.personalityOptions[1].label,
                                desc: t.quiz.personalityOptions[1].desc,
                              },
                              {
                                value: "sharp and tailored",
                                label: t.quiz.personalityOptions[2].label,
                                desc: t.quiz.personalityOptions[2].desc,
                              },
                              {
                                value: "relaxed and approachable",
                                label: t.quiz.personalityOptions[3].label,
                                desc: t.quiz.personalityOptions[3].desc,
                              },
                            ].map((opt) => (
                              <FormItem key={opt.value} className="relative">
                                <FormControl>
                                  <RadioGroupItem
                                    value={opt.value}
                                    className="peer sr-only"
                                  />
                                </FormControl>
                                <FormLabel className="flex flex-col cursor-pointer border border-border/60 bg-card/50 backdrop-blur-sm p-6 rounded-xl hover:bg-muted/50 hover:border-purple-500/40 peer-data-[state=checked]:border-purple-500 peer-data-[state=checked]:ring-1 peer-data-[state=checked]:ring-purple-500 peer-data-[state=checked]:bg-purple-500/5 transition-all duration-200">
                                  <span className="font-semibold text-lg mb-1">
                                    {opt.label}
                                  </span>
                                  <span className="text-sm text-muted-foreground font-normal">
                                    {opt.desc}
                                  </span>
                                </FormLabel>
                              </FormItem>
                            ))}
                          </RadioGroup>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </motion.div>
              )}

              {/* Step 1: Lifestyle & Budget */}
              {step === 1 && (
                <motion.div
                  key="step-1"
                  initial={{ opacity: 0, x: 40 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -40 }}
                  transition={{ duration: 0.35 }}
                  className="space-y-12"
                >
                  <FormField
                    control={form.control}
                    name="lifestyle"
                    render={({ field }) => (
                      <FormItem className="space-y-6">
                        <FormLabel className="text-2xl font-bold">
                          {t.quiz.lifestyleQuestion}
                        </FormLabel>
                        <FormControl>
                          <RadioGroup
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                            className="grid grid-cols-1 md:grid-cols-3 gap-4"
                          >
                            {[
                              "Corporate/Office",
                              "Remote Worker",
                              "Creative Studio",
                              "Always on the go",
                              "Student",
                              "Nightlife/Events",
                            ].map((val) => (
                              <FormItem key={val}>
                                <FormControl>
                                  <RadioGroupItem
                                    value={val}
                                    className="peer sr-only"
                                  />
                                </FormControl>
                                <FormLabel className="flex items-center justify-center text-center cursor-pointer border border-border/60 bg-card/50 backdrop-blur-sm p-4 rounded-xl hover:bg-muted/50 hover:border-purple-500/40 peer-data-[state=checked]:bg-gradient-to-r peer-data-[state=checked]:from-purple-600 peer-data-[state=checked]:to-indigo-600 peer-data-[state=checked]:text-white peer-data-[state=checked]:border-transparent transition-all duration-200 h-full">
                                  {translateOption(language, "lifestyle", val)}
                                </FormLabel>
                              </FormItem>
                            ))}
                          </RadioGroup>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="budget"
                    render={({ field }) => (
                      <FormItem className="space-y-6">
                        <FormLabel className="text-2xl font-bold">
                          {t.quiz.budgetQuestion}
                        </FormLabel>
                        <FormControl>
                          <RadioGroup
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                            className="grid grid-cols-1 md:grid-cols-3 gap-4"
                          >
                            {[
                              {
                                value: "budget",
                                label: t.quiz.budgetOptions[0].label,
                                desc: t.quiz.budgetOptions[0].desc,
                              },
                              {
                                value: "mid-range",
                                label: t.quiz.budgetOptions[1].label,
                                desc: t.quiz.budgetOptions[1].desc,
                              },
                              {
                                value: "luxury",
                                label: t.quiz.budgetOptions[2].label,
                                desc: t.quiz.budgetOptions[2].desc,
                              },
                            ].map((opt) => (
                              <FormItem key={opt.value}>
                                <FormControl>
                                  <RadioGroupItem
                                    value={opt.value}
                                    className="peer sr-only"
                                  />
                                </FormControl>
                                <FormLabel className="flex flex-col cursor-pointer border border-border/60 bg-card/50 backdrop-blur-sm p-4 rounded-xl hover:bg-muted/50 hover:border-purple-500/40 peer-data-[state=checked]:border-purple-500 peer-data-[state=checked]:bg-purple-500/5 transition-all duration-200">
                                  <span className="font-semibold">
                                    {opt.label}
                                  </span>
                                  <span className="text-xs text-muted-foreground font-normal mt-1">
                                    {opt.desc}
                                  </span>
                                </FormLabel>
                              </FormItem>
                            ))}
                          </RadioGroup>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </motion.div>
              )}

              {/* Step 2: Body Type */}
              {step === 2 && (
                <motion.div
                  key="step-2"
                  initial={{ opacity: 0, x: 40 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -40 }}
                  transition={{ duration: 0.35 }}
                  className="space-y-12"
                >
                  <FormField
                    control={form.control}
                    name="bodyType"
                    render={({ field }) => (
                      <FormItem className="space-y-6">
                        <FormLabel className="text-2xl font-bold">
                          {t.quiz.bodyTypeQuestion}
                        </FormLabel>
                        <FormControl>
                          <RadioGroup
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                            className="grid grid-cols-2 md:grid-cols-3 gap-4"
                          >
                            {[
                              "Slim/Straight",
                              "Athletic/Muscular",
                              "Curvy/Hourglass",
                              "Broad/Sturdy",
                              "Petite",
                              "Tall/Long",
                            ].map((val) => (
                              <FormItem key={val}>
                                <FormControl>
                                  <RadioGroupItem
                                    value={val}
                                    className="peer sr-only"
                                  />
                                </FormControl>
                                <FormLabel className="flex items-center justify-center cursor-pointer border border-border/60 bg-card/50 backdrop-blur-sm p-6 rounded-xl hover:bg-muted/50 hover:border-purple-500/40 peer-data-[state=checked]:bg-gradient-to-r peer-data-[state=checked]:from-purple-600 peer-data-[state=checked]:to-indigo-600 peer-data-[state=checked]:text-white peer-data-[state=checked]:border-transparent transition-all duration-200">
                                  {translateOption(language, "bodyType", val)}
                                </FormLabel>
                              </FormItem>
                            ))}
                          </RadioGroup>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="undertone"
                    render={({ field }) => (
                      <FormItem className="space-y-6">
                        <FormLabel className="text-2xl font-bold">
                          {t.quiz.undertoneQuestion}
                        </FormLabel>
                        <p className="text-sm text-muted-foreground mt-[-10px]">
                          {t.quiz.undertoneHint}
                        </p>
                        <FormControl>
                          <RadioGroup
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                            className="grid grid-cols-1 md:grid-cols-3 gap-4"
                          >
                            {[
                              { id: "warm", label: t.quiz.undertoneOptions[0].label },
                              { id: "cool", label: t.quiz.undertoneOptions[1].label },
                              { id: "neutral", label: t.quiz.undertoneOptions[2].label }
                            ].map((opt) => (
                              <FormItem key={opt.id}>
                                <FormControl>
                                  <RadioGroupItem
                                    value={opt.id}
                                    className="peer sr-only"
                                  />
                                </FormControl>
                                <FormLabel className="flex items-center justify-center cursor-pointer border border-border/60 bg-card/50 backdrop-blur-sm p-6 rounded-xl hover:bg-muted/50 hover:border-purple-500/40 peer-data-[state=checked]:bg-gradient-to-r peer-data-[state=checked]:from-purple-600 peer-data-[state=checked]:to-indigo-600 peer-data-[state=checked]:text-white peer-data-[state=checked]:border-transparent transition-all duration-200">
                                  {opt.label}
                                </FormLabel>
                              </FormItem>
                            ))}
                          </RadioGroup>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </motion.div>
              )}

              {/* Step 3: Colors & Fashion Taste */}
              {step === 3 && (
                <motion.div
                  key="step-3"
                  initial={{ opacity: 0, x: 40 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -40 }}
                  transition={{ duration: 0.35 }}
                  className="space-y-12"
                >
                  <FormField
                    control={form.control}
                    name="colorPreferences"
                    render={() => (
                      <FormItem className="space-y-6">
                        <FormLabel className="text-2xl font-bold">
                          {t.quiz.colorQuestion}{" "}
                          <span className="text-base font-normal text-muted-foreground">
                            {t.quiz.selectMultiple}
                          </span>
                        </FormLabel>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                          {[
                            {
                              id: "monochrome",
                              label: t.quiz.colorOptions[0].label,
                              hex: "#1a1a1a",
                            },
                            {
                              id: "neutrals",
                              label: t.quiz.colorOptions[1].label,
                              hex: "#D2B48C",
                            },
                            {
                              id: "jewel",
                              label: t.quiz.colorOptions[2].label,
                              hex: "#002FA7",
                            },
                            {
                              id: "pastels",
                              label: t.quiz.colorOptions[3].label,
                              hex: "#FFB7B2",
                            },
                            {
                              id: "earth",
                              label: t.quiz.colorOptions[4].label,
                              hex: "#556B2F",
                            },
                            {
                              id: "neons",
                              label: t.quiz.colorOptions[5].label,
                              hex: "#CCFF00",
                            },
                          ].map((item) => (
                            <FormField
                              key={item.id}
                              control={form.control}
                              name="colorPreferences"
                              render={({ field }) => {
                                return (
                                  <FormItem className="relative flex flex-col items-center">
                                    <FormControl>
                                      <Checkbox
                                        checked={field.value?.includes(item.id)}
                                        onCheckedChange={(checked) => {
                                          return checked
                                            ? field.onChange([
                                                ...field.value,
                                                item.id,
                                              ])
                                            : field.onChange(
                                                field.value?.filter(
                                                  (value) => value !== item.id
                                                )
                                              );
                                        }}
                                        className="peer sr-only"
                                      />
                                    </FormControl>
                                    <FormLabel className="w-full flex flex-col cursor-pointer items-center gap-3 border border-border/60 bg-card/50 backdrop-blur-sm p-5 rounded-xl hover:bg-muted/50 hover:border-purple-500/40 peer-data-[state=checked]:border-purple-500 peer-data-[state=checked]:bg-purple-500/5 peer-data-[state=checked]:ring-1 peer-data-[state=checked]:ring-purple-500 transition-all duration-200">
                                      <div
                                        className="w-12 h-12 rounded-full border-2 border-border/30 shadow-lg"
                                        style={{
                                          backgroundColor: item.hex,
                                        }}
                                      />
                                      <span className="text-sm font-medium">
                                        {item.label}
                                      </span>
                                    </FormLabel>
                                  </FormItem>
                                );
                              }}
                            />
                          ))}
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="fashionTaste"
                    render={() => (
                      <FormItem className="space-y-6">
                        <FormLabel className="text-2xl font-bold">
                          {t.quiz.tasteQuestion}{" "}
                          <span className="text-base font-normal text-muted-foreground">
                            {t.quiz.selectMultiple}
                          </span>
                        </FormLabel>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                          {[
                            "Minimalist",
                            "Streetwear",
                            "Avant-Garde",
                            "Classic/Preppy",
                            "Bohemian",
                            "Gorpcore",
                            "Y2K",
                            "Dark Academia",
                            "Techwear",
                          ].map((taste) => (
                            <FormField
                              key={taste}
                              control={form.control}
                              name="fashionTaste"
                              render={({ field }) => {
                                return (
                                  <FormItem>
                                    <FormControl>
                                      <Checkbox
                                        checked={field.value?.includes(taste)}
                                        onCheckedChange={(checked) => {
                                          return checked
                                            ? field.onChange([
                                                ...field.value,
                                                taste,
                                              ])
                                            : field.onChange(
                                                field.value?.filter(
                                                  (value) => value !== taste
                                                )
                                              );
                                        }}
                                        className="peer sr-only"
                                      />
                                    </FormControl>
                                    <FormLabel className="flex justify-center w-full cursor-pointer border border-border/60 bg-card/50 backdrop-blur-sm p-3 rounded-xl hover:bg-muted/50 hover:border-purple-500/40 peer-data-[state=checked]:bg-gradient-to-r peer-data-[state=checked]:from-purple-600 peer-data-[state=checked]:to-indigo-600 peer-data-[state=checked]:text-white peer-data-[state=checked]:border-transparent transition-all duration-200">
                                      {translateOption(language, "fashionTaste", taste)}
                                    </FormLabel>
                                  </FormItem>
                                );
                              }}
                            />
                          ))}
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                 </motion.div>
              )}

              {/* Step 4: Gender & Season */}
              {step === 4 && (
                <motion.div
                  key="step-4"
                  initial={{ opacity: 0, x: 40 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -40 }}
                  transition={{ duration: 0.35 }}
                  className="space-y-12"
                >
                  <FormField
                    control={form.control}
                    name="gender"
                    render={({ field }) => (
                      <FormItem className="space-y-6">
                        <FormLabel className="text-2xl font-bold">
                          {t.quiz.genderQuestion}
                        </FormLabel>
                        <FormControl>
                          <RadioGroup
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                            className="grid grid-cols-2 md:grid-cols-4 gap-4"
                          >
                            {[
                              { id: "male", label: t.quiz.genderOptions[0].label },
                              { id: "female", label: t.quiz.genderOptions[1].label },
                              { id: "non-binary", label: t.quiz.genderOptions[2].label },
                              { id: "prefer-not", label: t.quiz.genderOptions[3].label }
                            ].map((opt) => (
                              <FormItem key={opt.id}>
                                <FormControl>
                                  <RadioGroupItem
                                    value={opt.id}
                                    className="peer sr-only"
                                  />
                                </FormControl>
                                <FormLabel className="flex items-center justify-center text-center cursor-pointer border border-border/60 bg-card/50 backdrop-blur-sm p-4 rounded-xl hover:bg-muted/50 hover:border-purple-500/40 peer-data-[state=checked]:bg-gradient-to-r peer-data-[state=checked]:from-purple-600 peer-data-[state=checked]:to-indigo-600 peer-data-[state=checked]:text-white peer-data-[state=checked]:border-transparent transition-all duration-200 h-full">
                                  {opt.label}
                                </FormLabel>
                              </FormItem>
                            ))}
                          </RadioGroup>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="season"
                    render={({ field }) => (
                      <FormItem className="space-y-6">
                        <FormLabel className="text-2xl font-bold">
                          {t.quiz.seasonQuestion}
                        </FormLabel>
                        <FormControl>
                          <RadioGroup
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                            className="grid grid-cols-2 md:grid-cols-4 gap-4"
                          >
                            {[
                              { id: "spring", label: t.quiz.seasonOptions[0].label },
                              { id: "summer", label: t.quiz.seasonOptions[1].label },
                              { id: "autumn", label: t.quiz.seasonOptions[2].label },
                              { id: "winter", label: t.quiz.seasonOptions[3].label }
                            ].map((opt) => (
                              <FormItem key={opt.id}>
                                <FormControl>
                                  <RadioGroupItem
                                    value={opt.id}
                                    className="peer sr-only"
                                  />
                                </FormControl>
                                <FormLabel className="flex items-center justify-center text-center cursor-pointer border border-border/60 bg-card/50 backdrop-blur-sm p-4 rounded-xl hover:bg-muted/50 hover:border-purple-500/40 peer-data-[state=checked]:bg-gradient-to-r peer-data-[state=checked]:from-purple-600 peer-data-[state=checked]:to-indigo-600 peer-data-[state=checked]:text-white peer-data-[state=checked]:border-transparent transition-all duration-200 h-full">
                                  {opt.label}
                                </FormLabel>
                              </FormItem>
                            ))}
                          </RadioGroup>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Navigation Buttons */}
            <div className="flex justify-between pt-8 border-t border-border/40 mt-12">
              <Button
                type="button"
                variant="outline"
                onClick={prevStep}
                disabled={step === 0 || isSubmitting}
                className="rounded-xl px-6 border-border/60"
              >
                <ArrowLeft className="mr-2 w-4 h-4" /> {t.quiz.back}
              </Button>

              {step < steps.length - 1 ? (
                <Button
                  type="button"
                  onClick={nextStep}
                  className="rounded-xl px-6 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-[0_0_20px_rgba(147,51,234,0.3)] hover:shadow-[0_0_30px_rgba(147,51,234,0.5)] transition-all duration-300"
                >
                  {t.quiz.continue} <ArrowRight className="ml-2 w-4 h-4" />
                </Button>
              ) : (
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-xl px-6 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-[0_0_20px_rgba(147,51,234,0.3)] hover:shadow-[0_0_30px_rgba(147,51,234,0.5)] transition-all duration-300"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 w-4 h-4 animate-spin" />{" "}
                      {t.quiz.decodingDNA}
                    </>
                  ) : (
                    <>
                      <Sparkles className="mr-2 w-4 h-4" /> {t.quiz.revealStyle}
                    </>
                  )}
                </Button>
              )}
            </div>
          </form>
        </Form>
      </div>
    </motion.div>
  );
}
