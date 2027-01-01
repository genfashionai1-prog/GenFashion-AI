import React from 'react';
import { Link } from 'wouter';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Sparkles, Wand2 } from 'lucide-react';

export default function StyleAdvisor() {
  return (
    <div className="space-y-12 max-w-6xl mx-auto pb-16 pt-12 px-4">
      <header className="border-b border-border/40 pb-8 text-center md:text-left">
        <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-background/70 px-3 py-1.5 text-xs font-medium text-purple-500 shadow-sm backdrop-blur mb-6">
          <Sparkles className="w-4 h-4" />
          <span>Style Advisor</span>
        </div>
        <h1 className="text-4xl md:text-5xl font-extrabold leading-tight">Your personal <span className="bg-gradient-to-r from-purple-500 to-indigo-500 bg-clip-text text-transparent">AI styling hub.</span></h1>
        <p className="text-muted-foreground text-lg max-w-2xl leading-relaxed mt-4 md:mx-0 mx-auto">
          Discover instantly curated looks, outfit recommendations, and styling insights tailored to your Style DNA.
        </p>
      </header>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="rounded-xl border-border/60 bg-card/50 backdrop-blur-sm shadow-sm hover:shadow-md transition-all">
          <CardContent className="space-y-5 p-8">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-purple-500/10 rounded-lg">
                <Wand2 className="w-6 h-6 text-purple-500" />
              </div>
              <h2 className="text-2xl font-bold">AI Styling Lab</h2>
            </div>
            <p className="text-base text-muted-foreground">
              Generate looks, refine your wardrobe, and get instant advice for every outfit and occasion.
            </p>
            <Button asChild className="rounded-xl h-12 px-6 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white w-full sm:w-auto">
              <a href="/lab" target="_blank" rel="noopener noreferrer">Open Styling Lab</a>
            </Button>
          </CardContent>
        </Card>

        <Card className="rounded-xl border-border/60 bg-card/50 backdrop-blur-sm shadow-sm hover:shadow-md transition-all">
          <CardContent className="space-y-5 p-8">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-indigo-500/10 rounded-lg">
                <Sparkles className="w-6 h-6 text-indigo-500" />
              </div>
              <h2 className="text-2xl font-bold">Personal Recommendations</h2>
            </div>
            <p className="text-base text-muted-foreground">
              Browse styled looks, shop recommended pieces, and unlock your best outfits with confidence.
            </p>
            <Button asChild variant="outline" className="rounded-xl h-12 px-6 w-full sm:w-auto border-border/60 hover:bg-muted">
              <Link href="/outfits">Browse Outfits</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
