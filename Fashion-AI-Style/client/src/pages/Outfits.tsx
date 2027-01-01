import { useState, useEffect } from "react";
import { useTheme } from "@/hooks/useTheme";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sparkles, Loader2, ShoppingBag, FolderHeart, Check } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "wouter";
import { authFetch } from "@/lib/auth-fetch";
import { useAuth } from "@/hooks/useAuth";

export default function Outfits() {
  const { firebaseUser } = useAuth();
  const currentUserId = firebaseUser?.uid;
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  async function saveOutfit(outfit: any) {
    if (!firebaseUser) return;
    const id = String(outfit.id);
    try {
      const r = await authFetch("/api/designs/save", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: firebaseUser.uid, title: outfit.name, prompt: `${outfit.name} · ${outfit.style}`, imageUrl: outfit.image,
          kind: "outfit", metadata: { style: outfit.style, price: outfit.price } }) });
      if (!r.ok) throw Error();
      setSavedIds(current => [...current, id]);
    } catch { /* Keep the recommendation available; the next click can retry. */ }
  }

  useEffect(() => {
    if (!currentUserId) {
      setLoading(false);
      return;
    }
    authFetch(`/api/recommendation/personalized?userId=${encodeURIComponent(currentUserId)}`)
      .then(r => r.json())
      .then(d => setData(d))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [currentUserId]);

  if (!currentUserId) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-4">
        <p className="text-muted-foreground">Please sign in to view personalized recommendations.</p>
        <Link href="/signin" className="text-primary hover:underline font-medium">Sign In</Link>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-12 space-y-12">
      <header className="space-y-4 text-center md:text-left">
        <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-indigo-500/10 px-3 py-1.5 text-xs font-medium text-indigo-500 mb-2">
          <Sparkles className="w-4 h-4" />
          <span>Tailored For You</span>
        </div>
        <h1 className="text-4xl font-extrabold">Personal Recommendations</h1>
        <p className="text-muted-foreground text-lg max-w-2xl">
          Based on your saved designs and Style DNA, we've curated a collection that matches your preferred aesthetic: 
          <span className="font-semibold text-foreground ml-1">"{data?.styleTheme}"</span>
        </p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {data?.outfits?.map((outfit: any, i: number) => (
          <motion.div key={outfit.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
            <Card className="overflow-hidden border-border/60 hover:shadow-lg transition-all group flex flex-col h-full bg-card/50 backdrop-blur-sm">
              <div className="aspect-[3/4] relative bg-muted overflow-hidden">
                <img src={outfit.image} alt={outfit.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                <div className="absolute top-3 left-3 bg-background/80 backdrop-blur-md px-2 py-1 rounded text-xs font-medium border border-border">
                  {outfit.style}
                </div>
              </div>
              <CardContent className="p-4 flex flex-col flex-1">
                <h3 className="font-bold text-lg mb-1">{outfit.name}</h3>
                <p className="text-xl font-semibold text-primary mb-4">${outfit.price}</p>
                <div className="mt-auto space-y-2">
                  <Button variant="outline" onClick={() => void saveOutfit(outfit)} disabled={savedIds.includes(String(outfit.id))} className="w-full">
                    {savedIds.includes(String(outfit.id)) ? <><Check className="w-4 h-4 mr-2"/>Saved to My Studio</> : <><FolderHeart className="w-4 h-4 mr-2"/>Save to My Studio</>}
                  </Button>
                  <Link
                    href={`/marketplace?q=${encodeURIComponent(outfit.name)}`}
                    className="inline-flex w-full items-center justify-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-all hover:bg-indigo-700 group-hover:shadow-md"
                  >
                    <ShoppingBag className="w-4 h-4 mr-2" />
                    Shop Item
                  </Link>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
