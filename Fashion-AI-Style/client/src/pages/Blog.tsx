import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Mail, ArrowRight, Tag, Clock, ChevronRight, Eye, Sparkles, BookOpen, Share2, X, Heart, TrendingUp, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { useTheme } from "@/hooks/useTheme";
import { useTranslation } from "@/hooks/useTranslation";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

const BLOG_POSTS = [
  {
    id: 1,
    title: "How to Discover Your Personal Style",
    excerpt: "The journey to self-expression begins with understanding your core identity. Learn the essential steps to finding a style that feels like home.",
    content: "Discovering your personal style is not about following trends; it is about self-discovery. First, audit your wardrobe and identify pieces that make you feel confident. Second, seek out inspiration from different style genres—whether minimal, preppy, vintage, or streetwear. Third, define three words that describe your ideal look (e.g., structured, minimal, classic). Finally, focus on fit and comfort, which are the true foundations of any good style.\n\nStart by clearing out items you haven't worn in over a year. This creates space—both physically and mentally—for new pieces that align with your evolving identity. Create a mood board on Pinterest or a physical collage of looks that inspire you. Notice recurring patterns: do you gravitate toward earth tones? Clean lines? Layered textures?\n\nRemember, personal style is a journey, not a destination. It evolves as you grow, and that's perfectly natural. The goal is to feel authentic and confident in what you wear every single day.",
    image: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=1200&h=600&fit=crop",
    category: "Style Tips",
    date: "Feb 24, 2026",
    readTime: "5 min",
    views: 1420,
    featured: true,
    author: "Sophie Martin",
    authorAvatar: "SM"
  },
  {
    id: 2,
    title: "5 Mistakes That Ruin Your Outfit",
    excerpt: "Even the best pieces can fail if worn incorrectly. Discover the most common styling pitfalls and how to fix them instantly.",
    content: "Many outfits fail due to simple errors. 1) Poor fit: wearing clothes that are too large or too small can disrupt silhouette. 2) Wrong colors: wearing tones that wash you out. 3) Neglecting footwear: shoes can make or break a suit or street look. 4) Too many accessories: choose one focal point. 5) Ignoring fabric contrast: mix textures like knits and leather for depth.\n\nThe most overlooked mistake? Not considering proportions. If you're wearing a oversized top, balance it with slim-fit bottoms. A structured blazer pairs best with relaxed trousers. This push-pull of volume creates visual harmony.\n\nAnother common error is ignoring the 'third piece rule.' An outfit with just a top and bottom often looks flat. Adding a third element—a jacket, scarf, watch, or statement bag—instantly elevates the look to feel intentional and polished.",
    image: "https://images.unsplash.com/photo-1485462537746-965f33f7f6a7?w=600&h=400&fit=crop",
    category: "Style Tips",
    date: "Feb 22, 2026",
    readTime: "4 min",
    views: 890,
    author: "Alex Chen",
    authorAvatar: "AC"
  },
  {
    id: 3,
    title: "How to Choose Colors for Your Skin Tone",
    excerpt: "The science behind color harmony is simpler than you think. Find the shades that make your complexion glow.",
    content: "Understanding your skin's undertone is key. Warm undertones look best in gold, olive, cream, and terracotta. Cool undertones pop in silver, blue, magenta, and jewel tones. Neutral undertones can pull off both. Use white paper to check: if your skin looks yellow, you're warm; if pink, you're cool.\n\nBeyond undertones, consider contrast levels. High-contrast individuals (dark hair, light skin) look striking in bold color combinations. Low-contrast individuals shine in tonal dressing—wearing shades within the same color family.\n\nPro tip: Your best colors are often found in the shades that earn you compliments. Pay attention to what you're wearing when people say 'you look great today'—that's your color palette speaking.",
    image: "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=600&h=400&fit=crop",
    category: "Color & Matching",
    date: "Feb 20, 2026",
    readTime: "6 min",
    views: 1105,
    author: "Maya Johnson",
    authorAvatar: "MJ"
  },
  {
    id: 4,
    title: "Build a Minimal Wardrobe That Lasts",
    excerpt: "Quality over quantity. Learn how to curate a timeless capsule collection that works for every occasion.",
    content: "A minimal wardrobe saves time and money. Focus on high-quality basics in neutral colors: a tailored blazer, white t-shirts, straight-leg dark denim, and sleek loafers. These items can be mixed and matched effortlessly to create dozens of unique styling combinations.\n\nThe 30-piece capsule wardrobe is a great starting point: 5 tops, 4 bottoms, 3 dresses/suits, 3 outerwear pieces, 5 shoes, 5 accessories, and 5 activewear items. Each piece should work with at least 3 others in your collection.\n\nInvest more in items you wear daily (jeans, shoes, outerwear) and save on trend pieces that may rotate out. A $200 pair of well-made boots you wear 200 times costs $1 per wear—far better value than $30 shoes that fall apart in a month.",
    image: "https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=600&h=400&fit=crop",
    category: "Smart Shopping",
    date: "Feb 18, 2026",
    readTime: "5 min",
    views: 750,
    author: "Liam Parker",
    authorAvatar: "LP"
  },
  {
    id: 5,
    title: "AI in Fashion: The Personalized Revolution",
    excerpt: "How algorithms are defining the future of personal style, custom recommendations, and sustainability.",
    content: "AI is reshaping fashion. By analyzing skin undertones, body silhouettes, and historical preferences, AI systems like GenFashionAI can recommend perfect clothing matches. This reduces waste from returns and helps shoppers find items they truly love.\n\nMachine learning models now predict trends months before they hit mainstream retail. Computer vision can analyze your existing wardrobe from photos and suggest new pieces that complement what you already own.\n\nThe future is hyper-personalized: imagine an AI that knows your schedule, the weather, and your style preferences—automatically curating daily outfit suggestions. That future is closer than you think, and GenFashionAI is at the forefront of this revolution.",
    image: "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=600&h=400&fit=crop",
    category: "Trends",
    date: "Feb 15, 2026",
    readTime: "7 min",
    views: 2150,
    author: "Dr. Amara Osei",
    authorAvatar: "AO"
  },
  {
    id: 6,
    title: "The Ultimate Guide to Gorpcore and Techwear",
    excerpt: "Utility meets aesthetic. Explore the rising trend of tactical garments, waterproof membranes, and tech styles.",
    content: "Gorpcore (inspired by outdoor hiking gear) and Techwear (functional city wear) focus heavily on utility. Think Gore-Tex fabrics, tactical pocket vests, and cargo joggers. To style it, balance loose tech bottoms with fitted top layers.\n\nKey brands leading this movement include Arc'teryx, Salomon, and Nike ACG for gorpcore, while ACRONYM, Stone Island Shadow Project, and Enfin Levé dominate the techwear space.\n\nThe beauty of this trend is its practicality. Every pocket serves a purpose, every fabric is engineered for performance. Start with a waterproof shell jacket and trail running sneakers, then layer in technical fabrics as you build your collection.",
    image: "https://images.unsplash.com/photo-1548883354-7622d03aca27?w=600&h=400&fit=crop",
    category: "Trends",
    date: "Feb 12, 2026",
    readTime: "5 min",
    views: 1280,
    author: "Kai Tanaka",
    authorAvatar: "KT"
  },
  {
    id: 7,
    title: "Dressing for the Seasons: Spring/Summer vs. Fall/Winter",
    excerpt: "Master the art of layering and fabric choice to stay stylish and comfortable all year round.",
    content: "Transitioning your closet between seasons requires planning. Summer calls for linen, silk, and cotton to maximize breathability. Winter demands layers—starting with a thermal base, adding wool or fleece, and topping with a windproof coat.\n\nSpring is all about versatile pieces: lightweight trenches, cotton knits, and canvas sneakers that can handle unpredictable weather. Fall is layering season—think turtlenecks under blazers, light scarves, and suede boots.\n\nThe key to year-round style is owning transitional pieces that work across seasons: a navy blazer, white button-down, dark denim, and clean white sneakers are truly seasonless staples.",
    image: "https://images.unsplash.com/photo-1506152983158-b4a74a01c721?w=600&h=400&fit=crop",
    category: "Style Tips",
    date: "Feb 09, 2026",
    readTime: "6 min",
    views: 940,
    author: "Sophie Martin",
    authorAvatar: "SM"
  },
  {
    id: 8,
    title: "Sustainable Fashion: Making Smarter Choices",
    excerpt: "How to read clothing labels, recognize greenwashing, and support circular fashion systems.",
    content: "Sustainable fashion starts with conscious purchases. Look for organic certifications (like GOTS), recycled materials, and fair-trade badges. Buy pieces meant to last years rather than cheap fast-fashion garments that wear out in months.\n\nLearn to spot greenwashing: vague claims like 'eco-friendly' without specific certifications are red flags. Look for transparency in supply chains and verifiable sustainability metrics.\n\nSupport circular fashion by buying secondhand, renting for special occasions, and properly caring for your garments. A well-maintained piece can last a decade or more, reducing your environmental footprint significantly.",
    image: "https://images.unsplash.com/photo-1544816155-12df9643f363?w=600&h=400&fit=crop",
    category: "Smart Shopping",
    date: "Feb 05, 2026",
    readTime: "8 min",
    views: 820,
    author: "Elena Rodriguez",
    authorAvatar: "ER"
  },
  {
    id: 9,
    title: "The Return of Y2K: Nostalgia in Modern Streetwear",
    excerpt: "Baggy denim, metallic finishes, and retro shades. How Y2K dominates contemporary aesthetics.",
    content: "Y2K fashion has returned with a modern twist. Wide-leg baggy denim, bright graphic shirts, tinted sunglasses, and tracksuits are seen everywhere. Integrate Y2K by combining one statement retro piece with modern minimal basics.\n\nThe key difference between the original Y2K era and its revival is intentionality. Today's take is more curated—pairing a vintage-style baby tee with high-waisted tailored trousers rather than going full head-to-toe retro.\n\nAccessories are where Y2K really shines in 2026: chunky platform sneakers, tiny sunglasses, butterfly clips, and layered chain necklaces add that nostalgic touch without overwhelming your look.",
    image: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=600&h=400&fit=crop",
    category: "Trends",
    date: "Jan 30, 2026",
    readTime: "5 min",
    views: 1690,
    author: "Alex Chen",
    authorAvatar: "AC"
  },
  {
    id: 10,
    title: "Understanding Body Geometry: Dress For Your Proportions",
    excerpt: "Learn how shoulder-to-hip ratios define your optimal clothing cuts, silhouettes, and fabric weight.",
    content: "Dressing for your body type is about balance. Rectangular shapes can add layers to build structure. Hourglass types look spectacular in belted coats that define the waist. Triangular bodies can broaden shoulders with lapels or patterned tops.\n\nThe golden ratio in fashion suggests your visual midpoint should appear at your natural waist. High-waisted pants and tucked-in tops help achieve this, elongating your legs and creating a balanced silhouette.\n\nRemember: body geometry guidelines are tools, not rules. Wear what makes you feel powerful. These tips simply help you understand why certain cuts feel more comfortable and flattering than others.",
    image: "https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?w=600&h=400&fit=crop",
    category: "Style Tips",
    date: "Jan 25, 2026",
    readTime: "7 min",
    views: 1310,
    author: "Dr. Amara Osei",
    authorAvatar: "AO"
  },
  {
    id: 11,
    title: "Capsule Wardrobes for the Professional Remote Worker",
    excerpt: "Look polished on Zoom calls while staying cozy. The hybrid wardrobe guide for the modern era.",
    content: "Remote work demands comfort but requires professional presentation. A hybrid wardrobe includes soft knit blazers, luxurious crewneck tees, clean polo shirts, and comfortable drawstring linen pants. Put-together yet effortless.\n\nThe 'Zoom zone' principle: invest in quality tops and visible accessories since your camera only captures the upper half. A structured blazer over a premium tee instantly reads as professional.\n\nFor video calls, solid colors photograph better than busy patterns. Jewel tones (burgundy, navy, emerald) add depth on camera. Avoid pure white (too bright) and thin stripes (they create a moiré effect on screen).",
    image: "https://images.unsplash.com/photo-1592878904946-b3cd8ae243d0?w=600&h=400&fit=crop",
    category: "Smart Shopping",
    date: "Jan 20, 2026",
    readTime: "4 min",
    views: 680,
    author: "Liam Parker",
    authorAvatar: "LP"
  },
  {
    id: 12,
    title: "Introduction to Color Theory and Creative Matching",
    excerpt: "Go beyond black and white. Master analogous, complementary, and triadic color coordination.",
    content: "Color matching is easy with the color wheel. Complementary colors (opposite on the wheel, like blue and orange) create high contrast and bold statements. Analogous colors (next to each other, like olive and forest green) offer subtle harmony.\n\nTriadic combinations (three colors equally spaced on the wheel) are bold but balanced—think navy, burnt orange, and sage green. Split-complementary schemes are more forgiving: choose a base color, then use the two colors adjacent to its complement.\n\nFor everyday dressing, the 60-30-10 rule works wonders: 60% of your outfit in a dominant neutral, 30% in a secondary color, and 10% in an accent. This creates a cohesive, visually interesting look every time.",
    image: "https://images.unsplash.com/photo-1520639888713-7851133b1ed0?w=600&h=400&fit=crop",
    category: "Color & Matching",
    date: "Jan 15, 2026",
    readTime: "6 min",
    views: 990,
    author: "Maya Johnson",
    authorAvatar: "MJ"
  }
];

const CATEGORIES = ["All", "Style Tips", "Color & Matching", "Trends", "Smart Shopping"];

export default function Blog() {
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [search, setSearch] = useState("");
  const { language, setLanguage } = useTheme();
  const t = useTranslation();
  const [activeCategory, setActiveCategory] = useState(t.blog.categories.all);
  const [selectedPost, setSelectedPost] = useState<typeof BLOG_POSTS[0] | null>(null);
  const [likedPosts, setLikedPosts] = useState<Set<number>>(new Set());

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    try {
      await apiRequest("POST", "/api/subscribers", { email });
      toast({
        title: t.blog.subscribeButton,
        description: t.blog.newsletterSubtitle,
      });
      setEmail("");
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to subscribe. You might already be on the list!",
      });
    }
  };

  const toggleLike = (postId: number) => {
    setLikedPosts(prev => {
      const next = new Set(prev);
      if (next.has(postId)) {
        next.delete(postId);
      } else {
        next.add(postId);
      }
      return next;
    });
  };

  const handleShare = (post: typeof BLOG_POSTS[0]) => {
    if (navigator.share) {
      navigator.share({ title: post.title, text: post.excerpt });
    } else {
      navigator.clipboard.writeText(post.title + " - " + post.excerpt);
      toast({ title: t.blog.shareArticle, description: "Link copied!" });
    }
  };

  const catAll = t.blog.categories.all;

  const filteredPosts = BLOG_POSTS.filter(post => {
    const matchesSearch = post.title.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = activeCategory === catAll || post.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

  const featuredPost = BLOG_POSTS.find(p => p.featured);
  const latestPosts = filteredPosts.filter(p => !p.featured || activeCategory !== catAll || search !== "");

  const getRelatedPosts = (post: typeof BLOG_POSTS[0]) => {
    return BLOG_POSTS.filter(p => p.id !== post.id && p.category === post.category).slice(0, 3);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }} className="min-h-screen bg-background text-foreground selection:bg-purple-500/30">
      {/* Header */}
      <section className="relative py-24 px-6 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-purple-500/10 via-transparent to-transparent opacity-50 pointer-events-none" />
        {/* Animated background orbs */}
        <div className="absolute top-20 left-10 w-72 h-72 bg-purple-600/5 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-10 right-10 w-96 h-96 bg-indigo-600/5 rounded-full blur-3xl animate-float" style={{ animationDelay: "2s" }} />
        <div className="max-w-4xl mx-auto relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="inline-flex items-center gap-2 bg-purple-500/10 border border-purple-500/20 rounded-full px-4 py-1.5 text-sm text-purple-400 font-medium mb-6"
          >
            <Sparkles className="w-4 h-4" />
            {BLOG_POSTS.length} {t.blog.readArticle}s
          </motion.div>
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-6xl font-extrabold tracking-tight mb-6 bg-gradient-to-r from-foreground via-purple-400 to-foreground bg-clip-text"
          >
            {t.blog.title}
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mx-auto max-w-2xl text-xl text-muted-foreground"
          >
            {t.blog.subtitle}
          </motion.p>
          <motion.div className="mt-4 flex justify-center">
            <div className="relative">
              <select value={language} onChange={(e) => setLanguage(e.target.value as any)} className="appearance-none rounded-full border border-border/60 bg-background/90 px-3 py-1.5 pr-7 text-xs font-semibold text-foreground shadow-sm">
                <option value="english">English</option>
                <option value="francais">Français</option>
                <option value="arabic">العربية</option>
                <option value="chinese">中文</option>
                <option value="espane">Español</option>
              </select>
              <svg className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-3 w-3 text-foreground/70" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M6 8l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Search & Categories */}
      <section className="pb-12 px-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="max-w-7xl mx-auto flex flex-col md:flex-row gap-6 items-center justify-between"
        >
          <div className="flex flex-wrap justify-center gap-2">
            {Object.entries(t.blog.categories).map(([key, label], idx) => (
              <motion.div
                key={key}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: idx * 0.05 }}
              >
                <Button
                  variant={activeCategory === label ? "default" : "outline"}
                  onClick={() => setActiveCategory(label)}
                  className={`rounded-full px-6 transition-all animate-fade-scale-in hover-lift ${activeCategory === label ? 'bg-purple-600 hover:bg-purple-700 shadow-lg shadow-purple-500/40' : 'border-border/60 hover:bg-muted'}`}
                >
                  {label}
                </Button>
              </motion.div>
            ))}
          </div>
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="relative w-full md:w-80"
          >
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <Input 
              placeholder={t.blog.searchPlaceholder} 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="rounded-full border-border/60 bg-background/70 pl-10 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/30 transition-all"
            />
          </motion.div>
        </motion.div>
      </section>

      {/* Main Content */}
      <section className="px-6 pb-24">
        <div className="max-w-7xl mx-auto">
          {/* Featured Article */}
          {featuredPost && activeCategory === t.blog.categories.all && search === "" && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.98, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.6 }}
              className="group relative mb-16 overflow-hidden rounded-3xl border border-border/60 hover-lift hover:border-purple-500/50 transition-all cursor-pointer"
              onClick={() => setSelectedPost(featuredPost)}
            >
              <div className="aspect-[21/9] overflow-hidden">
                <motion.img 
                  src={featuredPost.image} 
                  alt={featuredPost.title} 
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                  whileHover={{ scale: 1.05 }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
              </div>
              <motion.div 
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="absolute bottom-0 left-0 p-8 md:p-12 w-full max-w-3xl"
              >
                <div className="flex items-center gap-3 mb-4">
                  <Badge className="bg-purple-600 px-3 py-1 animate-bounce-up">{t.blog.featuredBadge}</Badge>
                  <span className="text-sm text-gray-300 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> {featuredPost.readTime} {t.blog.minRead}
                  </span>
                  <span className="text-sm text-gray-300 flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5" /> {featuredPost.views.toLocaleString()} {t.blog.views}
                  </span>
                </div>
                <h2 className="text-3xl md:text-5xl font-bold mb-4 group-hover:text-purple-400 transition-colors">{featuredPost.title}</h2>
                <p className="text-gray-300 text-lg mb-6 line-clamp-2">{featuredPost.excerpt}</p>
                <div className="flex items-center gap-4">
                  <motion.div
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <Button className="bg-white text-black hover:bg-gray-200 rounded-full px-8 h-12 flex items-center gap-2 group/btn shadow-lg">
                      <BookOpen className="w-4 h-4" /> {t.blog.readMore} <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                    </Button>
                  </motion.div>
                  {/* Author Badge */}
                  <div className="hidden md:flex items-center gap-2 text-sm text-gray-400">
                    <div className="w-8 h-8 rounded-full bg-purple-600/30 flex items-center justify-center text-purple-300 font-bold text-xs">
                      {featuredPost.authorAvatar}
                    </div>
                    {featuredPost.author}
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}

          {/* Stats Bar */}
          {activeCategory === t.blog.categories.all && search === "" && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12"
            >
              {[
                { icon: BookOpen, value: BLOG_POSTS.length, label: "Articles" },
                { icon: Eye, value: BLOG_POSTS.reduce((s, p) => s + p.views, 0).toLocaleString(), label: "Total Views" },
                { icon: Tag, value: CATEGORIES.length - 1, label: "Categories" },
                { icon: TrendingUp, value: "Weekly", label: "New Content" }
              ].map((stat, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 + i * 0.05 }}
                  className="glass-panel rounded-2xl p-4 text-center hover-lift border border-border/40"
                >
                  <stat.icon className="w-5 h-5 mx-auto mb-2 text-purple-400" />
                  <div className="text-2xl font-bold">{stat.value}</div>
                  <div className="text-xs text-muted-foreground">{stat.label}</div>
                </motion.div>
              ))}
            </motion.div>
          )}

          {/* Grid Articles */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {latestPosts.map((post, i) => (
              <motion.div
                key={post.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="glass-panel group flex flex-col overflow-hidden rounded-2xl hover-lift hover:border-purple-500/30 border-border/60 transition-all cursor-pointer"
                onClick={() => setSelectedPost(post)}
              >
                <div className="aspect-video overflow-hidden relative">
                  <motion.img
                    src={post.image}
                    alt={post.title}
                    className="w-full h-full object-cover transition-transform duration-500"
                    whileHover={{ scale: 1.1 }}
                  />
                  <motion.div
                    className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                    initial={{ opacity: 0 }}
                    whileHover={{ opacity: 1 }}
                  >
                    <div className="bg-white/20 backdrop-blur-sm rounded-full p-3">
                      <BookOpen className="w-6 h-6 text-white" />
                    </div>
                  </motion.div>
                  {/* Like button */}
                  <button
                    onClick={(e) => { e.stopPropagation(); toggleLike(post.id); }}
                    className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center hover:bg-black/50 transition-all z-10"
                  >
                    <Heart className={`w-4 h-4 transition-all ${likedPosts.has(post.id) ? 'fill-red-500 text-red-500 scale-110' : 'text-white'}`} />
                  </button>
                  {/* Read time badge */}
                  <div className="absolute bottom-3 left-3 bg-black/40 backdrop-blur-sm rounded-full px-3 py-1 text-xs text-white flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {post.readTime}
                  </div>
                </div>

                <motion.div
                  className="p-6 flex flex-col flex-1"
                  initial={{ opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.08 + 0.1 }}
                >
                  <div className="flex items-center gap-3 text-sm text-gray-500 mb-3">
                    <Tag className="w-3 h-3 text-purple-400" />
                    <span className="text-purple-400 font-bold uppercase tracking-wider text-xs">{post.category}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1 text-xs">
                      <Eye className="w-3 h-3" /> {post.views.toLocaleString()}
                    </span>
                  </div>

                  <h3 className="text-xl font-bold mb-3 group-hover:text-purple-400 transition-colors line-clamp-2">
                    {post.title}
                  </h3>
                  <p className="mb-5 flex-1 text-sm text-muted-foreground line-clamp-3">
                    {post.excerpt}
                  </p>

                  {/* Author + Read More */}
                  <div className="flex items-center justify-between mt-auto pt-4 border-t border-border/30">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-purple-600/20 flex items-center justify-center text-purple-400 font-bold text-[10px]">
                        {post.authorAvatar}
                      </div>
                      <span className="text-xs text-muted-foreground">{post.author}</span>
                    </div>
                    <motion.div
                      className="flex items-center text-purple-400 font-bold text-sm group/link"
                      whileHover={{ x: 4 }}
                    >
                      {t.blog.readArticle}{" "}
                      <ChevronRight className="w-4 h-4 group-hover/link:translate-x-1 transition-transform" />
                    </motion.div>
                  </div>
                </motion.div>
              </motion.div>
            ))}
          </div>

          {filteredPosts.length === 0 && (
            <div className="py-20 text-center text-gray-500">
              <BookOpen className="w-12 h-12 mx-auto mb-4 text-purple-400/30" />
              <p className="text-xl">{t.blog.noArticles}</p>
              <Button variant="link" onClick={() => { setSearch(""); setActiveCategory(t.blog.categories.all); }} className="text-purple-500 mt-2">{t.blog.clearFilters}</Button>
            </div>
          )}
        </div>
      </section>

      {/* Newsletter Section */}
      <section className="py-24 px-6 border-t border-border/40 bg-muted/40">
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="max-w-4xl mx-auto glass-panel p-8 md:p-16 rounded-3xl text-center relative overflow-hidden hover-lift"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-purple-600/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 animate-float" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-indigo-600/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2 animate-float" style={{ animationDelay: "1.5s" }} />
          <div className="relative z-10">
            <motion.div 
              initial={{ scale: 0.8, opacity: 0 }}
              whileInView={{ scale: 1, opacity: 1 }}
              viewport={{ once: true }}
              className="w-16 h-16 bg-purple-600/20 rounded-2xl flex items-center justify-center mx-auto mb-6 text-purple-400 animate-pulse-scale"
            >
              <Mail className="w-8 h-8" />
            </motion.div>
            <motion.h2 
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="text-3xl font-bold mb-4"
            >
              {t.blog.newsletterTitle}
            </motion.h2>
            <motion.p 
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
              className="mx-auto mb-10 max-w-md text-muted-foreground"
            >
              {t.blog.newsletterSubtitle}
            </motion.p>
            <motion.form 
              onSubmit={handleSubscribe} 
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: 0.3 }}
              className="flex flex-col sm:flex-row gap-3 max-w-lg mx-auto animate-slide-in-up"
            >
              <Input 
                type="email" 
                placeholder={t.blog.emailPlaceholder} 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="h-12 bg-background/80 border-border/60 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/30 rounded-xl flex-1 transition-all"
              />
              <motion.div
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Button 
                  type="submit" 
                  className="h-12 bg-purple-600 hover:bg-purple-700 text-white font-bold px-8 rounded-xl shadow-lg shadow-purple-900/20 w-full sm:w-auto transition-all"
                >
                  {t.blog.subscribeButton}
                </Button>
              </motion.div>
            </motion.form>
          </div>
        </motion.div>
      </section>

      {/* ===== Article Reading Modal ===== */}
      <AnimatePresence>
        {selectedPost && (
          <Dialog open={!!selectedPost} onOpenChange={(open) => { if (!open) setSelectedPost(null); }}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto p-0 rounded-2xl border-border/60 bg-background">
              {/* Hero Image */}
              <div className="relative aspect-video w-full overflow-hidden rounded-t-2xl">
                <img
                  src={selectedPost.image}
                  alt={selectedPost.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-background via-background/30 to-transparent" />
                {/* Close button */}
                <button
                  onClick={() => setSelectedPost(null)}
                  className="absolute top-4 right-4 w-10 h-10 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center hover:bg-black/60 transition-all text-white z-10"
                >
                  <X className="w-5 h-5" />
                </button>
                {/* Category & Stats overlay */}
                <div className="absolute bottom-6 left-6 flex items-center gap-3">
                  <Badge className="bg-purple-600 px-4 py-1.5 text-sm">{selectedPost.category}</Badge>
                  <span className="text-sm text-white/80 flex items-center gap-1 bg-black/30 backdrop-blur-sm rounded-full px-3 py-1">
                    <Clock className="w-3.5 h-3.5" /> {selectedPost.readTime} {t.blog.minRead}
                  </span>
                  <span className="text-sm text-white/80 flex items-center gap-1 bg-black/30 backdrop-blur-sm rounded-full px-3 py-1">
                    <Eye className="w-3.5 h-3.5" /> {selectedPost.views.toLocaleString()} {t.blog.views}
                  </span>
                </div>
              </div>

              {/* Content */}
              <div className="px-8 md:px-12 py-8">
                {/* Title */}
                <DialogHeader className="mb-6">
                  <DialogTitle className="text-3xl md:text-4xl font-extrabold leading-tight tracking-tight">
                    {selectedPost.title}
                  </DialogTitle>
                  <DialogDescription className="sr-only">{selectedPost.excerpt}</DialogDescription>
                </DialogHeader>

                {/* Author & Date Row */}
                <div className="flex items-center justify-between mb-8 pb-6 border-b border-border/30">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center text-white font-bold text-sm">
                      {selectedPost.authorAvatar}
                    </div>
                    <div>
                      <div className="font-semibold text-sm">{selectedPost.author}</div>
                      <div className="text-xs text-muted-foreground flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> {selectedPost.date}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => toggleLike(selectedPost.id)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all ${likedPosts.has(selectedPost.id) ? 'bg-red-500/10 text-red-500' : 'bg-muted text-muted-foreground hover:bg-muted/80'}`}
                    >
                      <Heart className={`w-4 h-4 ${likedPosts.has(selectedPost.id) ? 'fill-red-500' : ''}`} />
                    </button>
                    <button
                      onClick={() => handleShare(selectedPost)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium bg-muted text-muted-foreground hover:bg-muted/80 transition-all"
                    >
                      <Share2 className="w-4 h-4" /> {t.blog.shareArticle}
                    </button>
                  </div>
                </div>

                {/* Excerpt */}
                <div className="mb-6 p-4 bg-purple-500/5 border border-purple-500/10 rounded-xl">
                  <p className="text-muted-foreground italic text-lg leading-relaxed">
                    {selectedPost.excerpt}
                  </p>
                </div>

                {/* Article Body */}
                <div className="prose prose-lg dark:prose-invert max-w-none">
                  {selectedPost.content.split('\n\n').map((paragraph, idx) => (
                    <motion.p
                      key={idx}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.1 }}
                      className="text-foreground/90 leading-relaxed text-base mb-5"
                    >
                      {paragraph}
                    </motion.p>
                  ))}
                </div>

                {/* Related Articles */}
                {getRelatedPosts(selectedPost).length > 0 && (
                  <div className="mt-10 pt-8 border-t border-border/30">
                    <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-purple-400" />
                      {t.blog.relatedArticles}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      {getRelatedPosts(selectedPost).map((related) => (
                        <motion.div
                          key={related.id}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => setSelectedPost(related)}
                          className="glass-panel rounded-xl overflow-hidden cursor-pointer hover:border-purple-500/30 transition-all border border-border/40"
                        >
                          <div className="aspect-video overflow-hidden">
                            <img src={related.image} alt={related.title} className="w-full h-full object-cover hover:scale-105 transition-transform duration-300" />
                          </div>
                          <div className="p-3">
                            <span className="text-[10px] text-purple-400 font-bold uppercase tracking-wider">{related.category}</span>
                            <h4 className="text-sm font-bold line-clamp-2 mt-1">{related.title}</h4>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </DialogContent>
          </Dialog>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
