import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Sparkles, Wand2, ImageIcon, Loader2 } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import { useTheme } from "@/hooks/useTheme";
import { translateOption } from "@/lib/i18n";

export default function DesignStudio() {
  const t = useTranslation();
  const { language } = useTheme();
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState("streetwear");
  const [mood, setMood] = useState("futuristic");
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  async function handleGenerate() {
    setLoading(true);
    setResult(null);

    try {
      const response = await fetch("/api/generate-fashion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, style, mood }),
      });

      const data = await response.json();
      setResult(data);
    } catch (error) {
      console.error(error);
      setResult({ status: "error", message: "Unable to generate design right now." });
    } finally {
      setLoading(false);
    }
  }

  const moodLabels: Record<string, Record<string, string>> = {
    english: { futuristic: "Futuristic", elegant: "Elegant", bold: "Bold", soft: "Soft" },
    francais: { futuristic: "Futuriste", elegant: "Élégant", bold: "Audacieux", soft: "Doux" },
    arabic: { futuristic: "مستقبلي", elegant: "أنيق", bold: "جريء", soft: "ناعم" },
    chinese: { futuristic: "未来感", elegant: "优雅", bold: "大胆", soft: "柔和" },
    espane: { futuristic: "Futurista", elegant: "Elegante", bold: "Audaz", soft: "Suave" }
  };

  const currentMoods = moodLabels[language] || moodLabels["english"];

  return (
    <div className="min-h-screen bg-[#09090b] text-white px-4 py-10">
      <div className="max-w-6xl mx-auto">
        <div className="mb-10 flex items-center gap-3 text-purple-300">
          <Sparkles className="w-6 h-6" />
          <span className="text-lg font-semibold">{t.designStudio.studio}</span>
        </div>

        <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-8">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="rounded-3xl border border-white/10 bg-white/5 p-8 backdrop-blur">
            <h1 className="text-4xl font-bold mb-4">{t.designStudio.title}</h1>
            <p className="text-gray-400 mb-8">{t.designStudio.subtitle}</p>

            <label className="block text-sm text-gray-300 mb-2">{t.designStudio.promptLabel}</label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={t.designStudio.promptPlaceholder}
              className="w-full min-h-[140px] rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none focus:border-purple-500"
            />

            <div className="grid md:grid-cols-2 gap-4 mt-6">
              <div>
                <label className="block text-sm text-gray-300 mb-2">{t.designStudio.styleLabel}</label>
                <select value={style} onChange={(e) => setStyle(e.target.value)} className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none">
                  <option value="streetwear">{translateOption(language, "fashionTaste", "Streetwear")}</option>
                  <option value="luxury">{translateOption(language, "fashionTaste", "Luxury")}</option>
                  <option value="minimal">{translateOption(language, "fashionTaste", "Minimalist")}</option>
                  <option value="retro">{translateOption(language, "fashionTaste", "Vintage")}</option>
                </select>
              </div>
              <div>
                <label className="block text-sm text-gray-300 mb-2">{t.designStudio.moodLabel}</label>
                <select value={mood} onChange={(e) => setMood(e.target.value)} className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none">
                  <option value="futuristic">{currentMoods.futuristic}</option>
                  <option value="elegant">{currentMoods.elegant}</option>
                  <option value="bold">{currentMoods.bold}</option>
                  <option value="soft">{currentMoods.soft}</option>
                </select>
              </div>
            </div>

            <button
              onClick={handleGenerate}
              disabled={loading || !prompt.trim()}
              className="mt-8 inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 px-5 py-3 font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
              {loading ? t.designStudio.generating : t.designStudio.generateDesign}
            </button>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="rounded-3xl border border-white/10 bg-gradient-to-br from-purple-500/10 to-indigo-500/10 p-8">
            <div className="flex items-center gap-2 text-purple-300 mb-4">
              <ImageIcon className="w-5 h-5" />
              <span className="font-semibold">{t.designStudio.result}</span>
            </div>

            {loading ? (
              <div className="flex min-h-[260px] items-center justify-center rounded-2xl border border-dashed border-white/10 bg-black/10">
                <div className="text-center text-gray-300">
                  <Loader2 className="mx-auto mb-3 h-8 w-8 animate-spin text-purple-400" />
                  <p>{t.designStudio.creating}</p>
                </div>
              </div>
            ) : result ? (
              <div className="space-y-4">
                <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                  <p className="text-sm text-gray-400 mb-2">{t.designStudio.status}</p>
                  <p className="font-semibold text-white">{result.status}</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                  <p className="text-sm text-gray-400 mb-2">{t.designStudio.prompt}</p>
                  <p className="text-white">{result.prompt}</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                  <p className="text-sm text-gray-400 mb-2">{t.designStudio.pipeline}</p>
                  <div className="flex flex-wrap gap-2">
                    {result.pipeline?.map((step: string) => (
                      <span key={step} className="rounded-full border border-purple-400/30 bg-purple-500/10 px-3 py-1 text-sm text-purple-200">{step}</span>
                    ))}
                  </div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                  <p className="text-sm text-gray-400 mb-2">{t.designStudio.preview}</p>
                  <a href={result.imageUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-purple-300 hover:text-white">
                    {t.designStudio.openImage} <ArrowRight className="w-4 h-4" />
                  </a>
                </div>
              </div>
            ) : (
              <div className="flex min-h-[260px] items-center justify-center rounded-2xl border border-dashed border-white/10 bg-black/10 text-center text-gray-400">
                {t.designStudio.emptyState}
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
