import { useEffect, useState, type FormEvent } from "react";
import { Link, useSearch, useLocation } from "wouter";
import { FASHION_COMMUNITIES, communityExists } from "@shared/fashion-communities";
import { STYLES } from "@shared/style-discovery";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { auth } from "@/lib/firebase";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/hooks/useTheme";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

type Post = { id: string; authorId: string; authorName: string; text: string; createdAt: number; editedAt?: number | null; image: string | null; likes: number; comments: number; style?: string | null; community?: string | null };
type Comment = { id: string; authorId: string; authorName: string; text: string; createdAt: number };
type SocialState = { likes: string[]; follows: string[] };
const paths: Record<string, string> = {
  heart: "M20.8 8.6c0 4.1-5.3 8.6-8.8 11.1C8.5 17.2 3.2 12.7 3.2 8.6c0-5.3 6.4-7 8.8-2.6 2.4-4.4 8.8-2.7 8.8 2.6Z",
  comment: "M21 11a9 9 0 0 1-9 9H4l1.5-4A9 9 0 1 1 21 11Z",
  image: "M3 4h18v16H3ZM3 16l5-5 4 4 4-6 5 7M8 8h.01",
  users: "M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM20 21v-2a4 4 0 0 0-3-3.9M16 3.2a4 4 0 0 1 0 7.6",
  plus: "M12 5v14M5 12h14",
  flag: "M5 21V4c6-4 8 4 15 0v10c-7 4-9-4-15 0",
};
function Icon({ name, filled = false }: { name: string; filled?: boolean }) {
  return <svg viewBox="0 0 24 24" className="h-5 w-5" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}
async function api<T>(url: string, options: RequestInit = {}, authenticated = false): Promise<T> {
  const headers = new Headers(options.headers);
  if (authenticated) {
    const user = auth.currentUser;
    if (!user?.emailVerified) throw new Error("Sign in with a verified account to continue.");
    headers.set("Authorization", "Bearer " + await user.getIdToken());
  }
  const res = await fetch(url, { ...options, headers });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || "Request failed. Please try again.");
  }
  return res.json() as Promise<T>;
}
function imageBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result).split(",")[1] || ""); reader.onerror = reject; reader.readAsDataURL(file); });
}
const json = (body: unknown): RequestInit => ({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map(s => s[0]?.toUpperCase()).join("") || "G";
function Avatar({ name }: { name: string }) {
  return <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gradient-to-br from-purple-600 to-indigo-700 text-sm font-bold text-white">{initials(name)}</span>;
}
export default function Social() {
  const { language } = useTheme();
  const ar = language === "arabic";
  const tr = (en: string, arabic: string) => ar ? arabic : en;
  const { firebaseUser, isAdmin } = useAuth();
  const uid = firebaseUser?.uid;
  const client = useQueryClient();
  const [tab, setTab] = useState<"explore" | "following" | "saved">("explore");
  const [text, setText] = useState("");
  const [postStyle, setPostStyle] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [reportId, setReportId] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [editing, setEditing] = useState<Post | null>(null);
  const [editText, setEditText] = useState("");
  const [editStyle, setEditStyle] = useState("");
  const [editCommunity, setEditCommunity] = useState("");
  const search = useSearch();
  const [, navigate] = useLocation();
  const params = new URLSearchParams(search);
  const community = communityExists(params.get("community")) ? params.get("community")! : "";
  const author = params.get("author") || "";
  const query = params.get("q") || "";
  const style = STYLES.includes(params.get("style") as any) ? params.get("style")! : "";
  const [searchText, setSearchText] = useState(query);
  const [postCommunity, setPostCommunity] = useState("");
  const memberships = useQuery({ queryKey: ["social-memberships", uid], enabled: !!uid,
    queryFn: () => api<{ communities: string[] }>("/api/social/memberships", {}, true) });
  function filters(changes: Record<string, string>) {
    const next = new URLSearchParams(search);
    next.delete("post");
    for (const [key, value] of Object.entries(changes)) { if (value) next.set(key, value); else next.delete(key); }
    navigate("/social" + (next.size ? "?" + next.toString() : ""));
    setTab("explore");
  }
  function join(id: string) {
    if (!requireLogin()) return;
    const joined = !memberships.data?.communities.includes(id);
    void action(async () => {
      await api("/api/social/communities/" + id + "/membership", { ...json({ joined }), method: "PUT" }, true);
      await client.invalidateQueries({ queryKey: ["social-memberships", uid] });
    });
  }
  const saved = useQuery({
    queryKey: ["social-saved-state", uid], enabled: !!uid,
    queryFn: () => api<{ saved: string[] }>("/api/social/saved/state", {}, true),
  });
  const feed = useInfiniteQuery({
    queryKey: ["social-feed", tab, uid, community, author, query, style],
    initialPageParam: "",
    queryFn: ({ pageParam }) => {
      const filtered = !!(community || author || query || style);
      const p = new URLSearchParams();
      if (pageParam) p.set("cursor", pageParam);
      if (community) p.set("community", community);
      if (author) p.set("author", author);
      if (query) p.set("q", query);
      if (style) p.set("style", style);
      return api<{ posts: Post[]; next: string | null }>((tab === "saved" ? "/api/social/saved" : tab === "following" ? "/api/social/following" : filtered ? "/api/social/discover" : "/api/social/feed") + (p.size ? "?" + p.toString() : ""), {}, tab !== "explore");
    },
    getNextPageParam: last => last.next || undefined,
  });
  const state = useQuery({
    queryKey: ["social-state", uid],
    queryFn: () => api<SocialState>("/api/social/state", {}, true),
    enabled: !!uid,
  });
  useEffect(() => {
    if (!image) { setPreview(""); return; }
    const url = URL.createObjectURL(image); setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);
  const focusId = new URLSearchParams(search).get("post") || "";
  const focused = useQuery({ queryKey: ["social-post", focusId], enabled: /^[a-f0-9-]{36}$/.test(focusId), queryFn: async () => {
    const r = await fetch("/api/social/posts/" + encodeURIComponent(focusId)); if (!r.ok) throw Error("Post unavailable"); return r.json() as Promise<Post>;
  } });
  const posts = focusId ? (focused.data ? [focused.data] : []) : (feed.data?.pages.flatMap(p => p.posts) || []);
  const refresh = async () => {
    await Promise.all([client.invalidateQueries({ queryKey: ["social-feed"] }), client.invalidateQueries({ queryKey: ["social-state", uid] }),
      client.invalidateQueries({ queryKey: ["social-post"] }), client.invalidateQueries({ queryKey: ["social-saved-state", uid] }), client.invalidateQueries({ queryKey: ["public-profile"] }), client.invalidateQueries({ queryKey: ["creator-posts"] })]);
  };
  async function action(fn: () => Promise<unknown>) {
    if (busy) return;
    setBusy(true); setNotice("");
    try { await fn(); } catch (err) { setNotice(err instanceof Error ? err.message : tr("Request failed.", "تعذر تنفيذ الطلب.")); }
    finally { setBusy(false); }
  }
  function requireLogin() {
    if (uid) return true;
    setNotice(tr("Sign in to interact with the community.", "سجل الدخول للتفاعل مع المجتمع."));
    return false;
  }
  function publish(event: FormEvent) {
    event.preventDefault();
    if (!requireLogin() || !text.trim()) return;
    void action(async () => {
      const encoded = image ? await imageBase64(image) : "";
      await api("/api/social/posts", json({ text: text.trim(), image: encoded, style: postStyle, community: postCommunity }), true);
      setText(""); setImage(null); setPostStyle(""); setPostCommunity(""); const input = document.getElementById("social-image") as HTMLInputElement | null; if (input) input.value = "";
      navigate("/social");
      setTab("explore"); await refresh(); setNotice(tr("Post published.", "تم نشر المنشور."));
    });
  }
  function like(id: string) {
    if (!requireLogin()) return;
    void action(async () => { await api("/api/social/posts/" + id + "/like", { ...json({ active: !state.data?.likes.includes(id) }), method: "PUT" }, true); await refresh(); });
  }
  function savePost(id: string) {
    if (!requireLogin() || !saved.isSuccess) return;
    void action(async () => {
      await api("/api/social/posts/" + id + "/save", { ...json({ active: !saved.data.saved.includes(id) }), method: "PUT" }, true);
      await refresh();
    });
  }
  function follow(id: string) {
    if (!requireLogin()) return;
    void action(async () => { await api("/api/social/follow/" + encodeURIComponent(id), { ...json({ active: !state.data?.follows.includes(id) }), method: "PUT" }, true); await refresh(); });
  }
  function startEdit(post: Post) {
    setNotice("");
    setEditing(post); setEditText(post.text); setEditStyle(post.style || ""); setEditCommunity(post.community || "");
  }
  function saveEdit(event: FormEvent) {
    event.preventDefault(); if (!editing || !editText.trim()) return;
    void action(async () => {
      await api("/api/social/posts/" + editing.id, { ...json({ text: editText.trim(), style: editStyle, community: editCommunity }), method: "PATCH" }, true);
      setEditing(null); await refresh(); setNotice(tr("Post updated.", "تم تحديث المنشور."));
    });
  }
  function remove(id: string) {
    if (!requireLogin() || !window.confirm(tr("Delete this post?", "حذف هذا المنشور؟"))) return;
    void action(async () => { await api("/api/social/posts/" + id, { method: "DELETE" }, true); await refresh(); });
  }
  function report() {
    if (!reportId || !reason.trim()) return;
    void action(async () => {
      await api("/api/social/posts/" + reportId + "/report", json({ reason }), true);
      setReportId(null); setReason(""); setNotice(tr("Report submitted.", "تم إرسال البلاغ."));
    });
  }
  return <main dir={ar ? "rtl" : "ltr"} className="min-h-screen bg-[#0b0b0e] px-4 pb-20 text-white">
    <section className="border-b border-white/10 bg-gradient-to-br from-[#20132f] via-[#100d17] to-[#0b0b0e]">
      <div className="mx-auto max-w-5xl px-2 py-12 sm:py-16">
        <span className="inline-flex items-center gap-2 rounded-full border border-purple-500/30 bg-purple-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-purple-300"><Icon name="users" /> Social</span>
        <h1 className="mt-4 text-4xl font-extrabold tracking-tight sm:text-5xl">{tr("Fashion community", "مجتمع الأزياء")}</h1>
        <p className="mt-3 max-w-xl text-zinc-400">{tr("Share your looks, follow creators, and join the conversation.", "شارك إطلالاتك وتابع المبدعين وشارك في الحوار.")}</p>
      </div>
    </section>
    <div className="mx-auto grid max-w-5xl gap-6 pt-7 lg:grid-cols-[minmax(0,1fr)_260px]">
      <div className="min-w-0 space-y-5">
        {uid ? <form onSubmit={publish} className="space-y-3 rounded-2xl border border-white/10 bg-[#15151a] p-4 sm:p-5">
          <div className="flex items-start gap-3"><Avatar name={firebaseUser?.displayName || "GenFashion"} />
            <textarea value={text} onChange={e => setText(e.target.value)} maxLength={2000} rows={3}
              aria-label={tr("Write a post", "اكتب منشوراً")} placeholder={tr("Share a look or fashion tip...", "شارك إطلالة أو نصيحة أزياء...")}
              className="min-h-20 flex-1 resize-y rounded-xl border border-white/10 bg-black/20 p-3 text-sm text-white outline-none focus:border-purple-500" /></div>
          {preview && <div className="relative"><img src={preview} alt={tr("Image preview", "معاينة الصورة")} className="max-h-72 rounded-xl object-contain" />
            <button type="button" onClick={() => { setImage(null); const el = document.getElementById("social-image") as HTMLInputElement; if (el) el.value = ""; }}
              className="absolute end-2 top-2 rounded-full bg-black/70 px-3 py-1 text-sm">{tr("Remove", "إزالة")}</button></div>}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 text-sm text-purple-300 hover:bg-white/5">
              <Icon name="image" /> {tr("Add photo", "إضافة صورة")}
              <input id="social-image" type="file" accept="image/jpeg,image/png" className="sr-only" onChange={e => {
                const file = e.target.files?.[0] || null;
                if (file && (!["image/jpeg", "image/png"].includes(file.type) || file.size > 5 * 1024 * 1024)) {
                  setNotice(tr("Choose a JPEG or PNG under 5 MB.", "اختر صورة JPEG أو PNG بحجم أقل من 5 ميغابايت.")); e.target.value = ""; setImage(null);
                } else setImage(file);
              }} />
            </label>
            <select aria-label="Style tag" value={postStyle} onChange={e => setPostStyle(e.target.value)} className="rounded-lg border border-white/10 bg-[#17171c] px-2 py-2 text-xs"><option value="">{tr("Style tag (optional)", "وسم الأسلوب (اختياري)")}</option>{STYLES.map(s => <option key={s} value={s}>{s}</option>)}</select>
            <select aria-label={tr("Post community", "مجتمع المنشور")} value={postCommunity} onChange={e => setPostCommunity(e.target.value)} className="rounded-lg border border-white/10 bg-[#17171c] px-2 py-2 text-xs">
              <option value="">{tr("General feed", "الموجز العام")}</option>{FASHION_COMMUNITIES.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <Button disabled={busy || !text.trim()} type="submit" className="gap-2 bg-purple-600 text-white hover:bg-purple-500"><Icon name="plus" /> {tr("Publish", "نشر")}</Button>
          </div>
        </form> : <div className="rounded-2xl border border-purple-500/20 bg-purple-500/10 p-4 text-sm">
          {tr("Sign in to share your looks and join the conversation.", "سجل الدخول لمشاركة إطلالاتك والمشاركة في الحوار.")}{" "}
          <Link href="/signin" className="font-semibold text-purple-300 underline">{tr("Sign in", "تسجيل الدخول")}</Link>
        </div>}
        {notice && <p role="status" className="rounded-xl border border-purple-500/30 bg-purple-500/10 p-3 text-sm text-purple-200">{notice}</p>}
        <form className="flex gap-2" onSubmit={e => { e.preventDefault(); filters({ q: searchText.trim(), author: "" }); }}>
          <input value={searchText} onChange={e => setSearchText(e.target.value)} placeholder={tr("Search looks, creators or styles", "ابحث عن إطلالات أو مبدعين أو أنماط")} className="min-w-0 flex-1 rounded-xl border border-white/15 bg-white/5 px-3 py-2" />
          <Button className="bg-purple-600 text-white">{tr("Search", "بحث")}</Button>
        </form>
        {(community || author || query || style) && <button className="text-sm text-purple-300 underline" onClick={() => { setSearchText(""); filters({ community: "", author: "", q: "", style: "" }); }}>{tr("Clear filters", "مسح الفلاتر")}</button>}
        <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
          {(["explore", "following", "saved"] as const).map(value => <button key={value} type="button" aria-pressed={tab === value} onClick={() => {
            if (value !== "explore" && !requireLogin()) return;
            if (community || author || query || style || focusId) { setSearchText(""); filters({ community: "", author: "", q: "", style: "" }); }
            setTab(value);
          }} className={"rounded-full px-5 py-2 text-sm font-semibold " + (tab === value ? "bg-purple-600 text-white" : "bg-white/5 text-zinc-300 hover:bg-white/10")}>
            {value === "explore" ? tr("Explore", "استكشف") : value === "following" ? tr("Following", "المتابَعون") : tr("Saved", "المحفوظات")}
          </button>)}
        </div>
        {focusId && <Link href="/social" className="text-sm text-purple-300 underline">{tr("Back to community", "العودة للمجتمع")}</Link>}
        {focusId && focused.isError && <p role="alert">{tr("Post unavailable.", "المنشور غير متاح.")}</p>}
        {(focusId ? focused.isLoading : feed.isLoading) ? <p className="py-10 text-center text-zinc-400">{tr("Loading community…", "جارٍ تحميل المجتمع…")}</p> :
          !focusId && feed.isError ? <div className="space-y-3 rounded-xl border border-white/10 p-5"><p>{tr("Could not load the feed.", "تعذر تحميل الموجز.")}</p><Button onClick={() => feed.refetch()}>{tr("Retry", "إعادة المحاولة")}</Button></div> :
          posts.length === 0 ? <p className="rounded-2xl border border-dashed border-white/15 p-8 text-center text-zinc-400">{tr("No posts here yet.", "لا توجد منشورات هنا بعد.")}</p> :
          posts.map(post => <article key={post.id} className="overflow-hidden rounded-2xl border border-white/10 bg-[#15151a]">
            <div className="flex items-center gap-3 p-4">
              <Avatar name={post.authorName} /><div className="min-w-0 flex-1"><Link href={"/u/" + encodeURIComponent(post.authorId)} className="truncate font-bold hover:text-purple-300">{post.authorName}</Link>
                <time className="text-xs text-zinc-500">{new Date(post.createdAt).toLocaleString(ar ? "ar" : "en")}</time>
                {post.editedAt && <span className="ms-2 text-xs text-zinc-500">{tr("Edited", "معدل")}</span>}</div>
              {uid && uid !== post.authorId && <button disabled={busy || !state.isSuccess} onClick={() => follow(post.authorId)}
                className="rounded-full border border-purple-500/40 px-3 py-1.5 text-xs font-semibold text-purple-300">
                {state.data?.follows.includes(post.authorId) ? tr("Following", "تتابعه") : tr("Follow", "متابعة")}
              </button>}
            </div>
            {(post.community || post.style) && <div className="flex flex-wrap gap-2 px-4 pb-2 text-xs text-purple-300">
              {post.community && <button onClick={() => filters({ community: post.community! })}>{FASHION_COMMUNITIES.find(c => c.id === post.community)?.name || post.community}</button>}
              {post.style && <button onClick={() => filters({ style: post.style! })}>#{post.style}</button>}
            </div>}
            <p className="whitespace-pre-wrap break-words px-4 pb-4 text-sm leading-relaxed text-zinc-200">{post.text}</p>
            {post.image && <img src={post.image} alt={tr("Community post image", "صورة المنشور")} loading="lazy" className="max-h-[650px] w-full bg-black object-contain" />}
            <div className="flex flex-wrap items-center gap-4 border-t border-white/10 px-4 py-3">
              <button disabled={busy || (!!uid && !state.isSuccess)} aria-label={tr("Like", "إعجاب")} aria-pressed={state.data?.likes.includes(post.id) || false} onClick={() => like(post.id)}
                className={"flex items-center gap-2 text-sm " + (state.data?.likes.includes(post.id) ? "text-pink-400" : "text-zinc-400")}>
                <Icon name="heart" filled={state.data?.likes.includes(post.id)} /> {post.likes}
              </button>
              <button disabled={busy || (!!uid && !saved.isSuccess)} onClick={() => savePost(post.id)} aria-pressed={saved.data?.saved.includes(post.id) || false} className={saved.data?.saved.includes(post.id) ? "text-sm text-purple-300" : "text-sm text-zinc-400"}>
                {saved.data?.saved.includes(post.id) ? tr("Saved", "محفوظ") : tr("Save", "حفظ")}
              </button>
              <Comments post={post} ar={ar} uid={uid} isAdmin={isAdmin} onError={setNotice} />
              <button className="text-xs text-zinc-400 hover:text-purple-300" onClick={() => {
                const url = new URL("/social", window.location.origin); url.searchParams.set("post", post.id);
                void navigator.clipboard.writeText(url.toString()).then(() => setNotice(tr("Link copied.", "تم نسخ الرابط.")))
                  .catch(() => setNotice(tr("Could not copy link.", "تعذر نسخ الرابط.")));
              }}>{tr("Share link", "مشاركة الرابط")}</button>
              {uid && <button disabled={busy} onClick={() => { if (uid === post.authorId) remove(post.id); else { setReportId(post.id); setReason(""); } }}
                className="ms-auto text-xs text-zinc-500 hover:text-purple-300">{uid === post.authorId ? tr("Delete", "حذف") : tr("Report", "إبلاغ")}</button>}
              {uid === post.authorId && <button disabled={busy} onClick={() => startEdit(post)} className="text-xs text-purple-300">{tr("Edit", "تعديل")}</button>}
            </div>
          </article>)}
        {!focusId && feed.hasNextPage && <Button variant="outline" disabled={feed.isFetchingNextPage} onClick={() => feed.fetchNextPage()} className="w-full border-white/15 bg-white/5 text-white">
          {feed.isFetchingNextPage ? tr("Loading…", "جارٍ التحميل…") : tr("Load more", "المزيد")}
        </Button>}
      </div>
      <aside className="h-fit space-y-4 rounded-2xl border border-white/10 bg-[#15151a] p-5">
        <h2 className="font-bold text-purple-300">{tr("Fashion communities", "مجتمعات الموضة")}</h2>
        {FASHION_COMMUNITIES.map(c => <div key={c.id} className="space-y-2 border-b border-white/10 pb-3">
          <button className={"text-sm font-semibold " + (community === c.id ? "text-purple-300" : "text-white")} onClick={() => filters({ community: c.id, author: "", q: "", style: "" })}>{c.name}</button>
          <p className="text-xs text-zinc-400">{c.description}</p>
          <button disabled={busy || (!!uid && !memberships.isSuccess)} className="text-xs text-purple-300" onClick={() => join(c.id)}>{memberships.data?.communities.includes(c.id) ? tr("Leave", "مغادرة") : tr("Join", "انضمام")}</button>
        </div>)}
        <h2 className="font-bold text-purple-300">{tr("Community guide", "دليل المجتمع")}</h2>
        <p className="mt-2 text-sm leading-relaxed text-zinc-400">{tr("Share original looks, respect other creators, and report inappropriate content.", "شارك إطلالاتك الأصلية واحترم المبدعين وأبلغ عن المحتوى غير المناسب.")}</p>
        {isAdmin && <Moderation ar={ar} />}
      </aside>
    </div>
    <Dialog open={!!editing} onOpenChange={open => { if (!open) setEditing(null); }}>
      <DialogContent className="border-white/10 bg-[#15151a] text-white">
        <DialogHeader><DialogTitle>{tr("Edit post", "تعديل المنشور")}</DialogTitle><DialogDescription className="text-zinc-400">{tr("Update your text and tags.", "حدّث النص والوسوم.")}</DialogDescription></DialogHeader>
        <form onSubmit={saveEdit} className="space-y-3">
          <textarea required maxLength={2000} value={editText} onChange={e => setEditText(e.target.value)} className="min-h-24 w-full rounded-xl border border-white/15 bg-black/20 p-3" />
          <select value={editStyle} onChange={e => setEditStyle(e.target.value)} className="w-full rounded-lg border border-white/15 bg-[#17171c] p-2">
            <option value="">{tr("No style tag", "بلا وسم أسلوب")}</option>{STYLES.map(s => <option key={s}>{s}</option>)}
          </select>
          <select value={editCommunity} onChange={e => setEditCommunity(e.target.value)} className="w-full rounded-lg border border-white/15 bg-[#17171c] p-2">
            <option value="">{tr("General feed", "الموجز العام")}</option>{FASHION_COMMUNITIES.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <Button disabled={busy || !editText.trim()} className="bg-purple-600 text-white">{tr("Save changes", "حفظ التعديلات")}</Button>
          {notice && <p role="alert" className="text-sm text-red-300">{notice}</p>}
        </form>
      </DialogContent>
    </Dialog>
    <Dialog open={!!reportId} onOpenChange={open => { if (!open) setReportId(null); }}>
      <DialogContent className="border-white/10 bg-[#15151a] text-white">
        <DialogHeader><DialogTitle>{tr("Report post", "الإبلاغ عن منشور")}</DialogTitle><DialogDescription className="text-zinc-400">{tr("Tell us why this post should be reviewed.", "اذكر سبب مراجعة المنشور.")}</DialogDescription></DialogHeader>
        <textarea value={reason} onChange={e => setReason(e.target.value)} maxLength={500} className="rounded-xl border border-white/15 bg-black/20 p-3" />
        <Button disabled={!reason.trim() || busy} onClick={report} className="bg-purple-600 text-white">{tr("Submit report", "إرسال البلاغ")}</Button>
      </DialogContent>
    </Dialog>
  </main>;
}
function Comments({ post, ar, uid, isAdmin, onError }: { post: Post; ar: boolean; uid?: string; isAdmin: boolean; onError: (s: string) => void }) {
  const tr = (en: string, arabic: string) => ar ? arabic : en;
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [editingId, setEditingId] = useState("");
  const [editText, setEditText] = useState("");
  const client = useQueryClient();
  const comments = useInfiniteQuery<{ comments: Comment[]; next: string | null }>({ queryKey: ["social-comments", post.id], enabled: open,
    initialPageParam: "", getNextPageParam: last => last.next || undefined,
    queryFn: ({ pageParam }) => api("/api/social/posts/" + post.id + "/comments" + (pageParam ? "?cursor=" + encodeURIComponent(String(pageParam)) : "")) });
  async function editComment(id: string) {
    if (sending || !editText.trim()) return;
    setSending(true);
    try {
      await api("/api/social/posts/" + post.id + "/comments/" + id, { ...json({ text: editText.trim() }), method: "PATCH" }, true);
      setEditingId("");
      await client.invalidateQueries({ queryKey: ["social-comments", post.id] });
    } catch { onError(tr("Could not edit comment.", "تعذر تعديل التعليق.")); }
    finally { setSending(false); }
  }
  async function removeComment(id: string) {
    if (sending || !window.confirm(tr("Delete this comment?", "حذف هذا التعليق؟"))) return;
    setSending(true);
    try {
      await api("/api/social/posts/" + post.id + "/comments/" + id, { method: "DELETE" }, true);
      await client.invalidateQueries({ queryKey: ["social-comments", post.id] });
      await client.invalidateQueries({ queryKey: ["social-feed"] });
      await client.invalidateQueries({ queryKey: ["social-post", post.id] });
    } catch { onError(tr("Could not delete comment.", "تعذر حذف التعليق.")); }
    finally { setSending(false); }
  }
  async function submit(event: FormEvent) {
    event.preventDefault(); if (!text.trim() || sending) return;
    setSending(true);
    try {
      await api("/api/social/posts/" + post.id + "/comments", json({ text }), true);
      setText(""); await client.invalidateQueries({ queryKey: ["social-comments", post.id] });
      await client.invalidateQueries({ queryKey: ["social-feed"] });
      await client.invalidateQueries({ queryKey: ["social-post", post.id] });
    } catch (err) { onError(err instanceof Error ? err.message : tr("Could not comment.", "تعذر التعليق.")); }
    finally { setSending(false); }
  }
  return <div className="contents">
    <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex items-center gap-2 text-sm text-zinc-400"><Icon name="comment" /> {post.comments}</button>
    {open && <div className="w-full space-y-3 border-t border-white/10 pt-3">
      {comments.isLoading && <p className="text-xs text-zinc-400">{tr("Loading…", "جارٍ التحميل…")}</p>}
      {comments.isError && <button onClick={() => comments.refetch()} className="text-xs text-purple-300">{tr("Retry comments", "إعادة تحميل التعليقات")}</button>}
      {comments.data?.pages.flatMap(p => p.comments).map(c => <div key={c.id} className="rounded-xl bg-white/5 p-3 text-sm">
        <Link href={"/u/" + encodeURIComponent(c.authorId)} className="font-semibold text-purple-300">{c.authorName}</Link>{editingId === c.id ? <form onSubmit={e => { e.preventDefault(); void editComment(c.id); }} className="space-y-2"><input value={editText} maxLength={500} onChange={e => setEditText(e.target.value)} className="w-full rounded border border-white/15 bg-black/20 p-2" /><button disabled={sending || !editText.trim()} className="text-purple-300"> {tr("Save", "حفظ")}</button><button type="button" onClick={() => setEditingId("")} className="ms-3 text-zinc-400">{tr("Cancel", "إلغاء")}</button></form> : <p className="break-words text-zinc-300">{c.text}</p>}
        {uid === c.authorId && editingId !== c.id && <button onClick={() => { setEditingId(c.id); setEditText(c.text); }} className="me-3 text-xs text-purple-300">{tr("Edit", "تعديل")}</button>}
        {uid && (uid === c.authorId || isAdmin) && <button disabled={sending} onClick={() => void removeComment(c.id)} className="mt-1 text-xs text-zinc-400">{tr("Delete", "حذف")}</button>}
      </div>)}
      {comments.hasNextPage && <button disabled={comments.isFetchingNextPage} onClick={() => void comments.fetchNextPage()} className="text-xs text-purple-300">{tr("More comments", "المزيد من التعليقات")}</button>}
      {uid && <form onSubmit={submit} className="flex gap-2"><input value={text} maxLength={500} onChange={e => setText(e.target.value)}
        aria-label={tr("Write a comment", "اكتب تعليقاً")} placeholder={tr("Write a comment…", "اكتب تعليقاً…")}
        className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm" />
        <Button disabled={!text.trim() || sending} className="bg-purple-600 text-white">{tr("Send", "إرسال")}</Button></form>}
    </div>}
  </div>;
}


type SocialReport = { id: string; postId: string; reason: string; createdAt: number; post?: Post | null };
function Moderation({ ar }: { ar: boolean }) {
  const tr = (en: string, arabic: string) => ar ? arabic : en;
  const client = useQueryClient();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const reports = useQuery({ queryKey: ["social-reports"], queryFn: () => api<{ reports: SocialReport[] }>("/api/social/reports", {}, true) });
  async function review(report: SocialReport, remove: boolean) {
    if (busy || (remove && !window.confirm(tr("Delete the reported post?", "حذف المنشور المبلغ عنه؟")))) return;
    setBusy(true); setError("");
    try {
      if (remove) await api("/api/social/posts/" + report.postId, { method: "DELETE" }, true);
      await api("/api/social/reports/" + report.id, { method: "PATCH" }, true);
      await client.invalidateQueries({ queryKey: ["social-reports"] });
      await client.invalidateQueries({ queryKey: ["social-feed"] });
    } catch (err) { setError(err instanceof Error ? err.message : "Review failed"); }
    finally { setBusy(false); }
  }
  return <section className="space-y-3 border-t border-white/10 pt-4">
    <h2 className="font-bold">{tr("Review reports", "مراجعة البلاغات")}</h2>
    {reports.isLoading && <p className="text-xs text-zinc-400">{tr("Loading…", "جارٍ التحميل…")}</p>}
    {reports.isError && <button onClick={() => reports.refetch()} className="text-sm text-purple-300">{tr("Retry", "إعادة المحاولة")}</button>}
    {reports.data?.reports.length === 0 && <p className="text-xs text-zinc-400">{tr("No pending reports.", "لا توجد بلاغات معلقة.")}</p>}
    {reports.data?.reports.map(r => <div key={r.id} className="space-y-2 rounded-xl bg-white/5 p-3 text-xs">
      <p className="break-all text-zinc-400">{r.postId}</p><p className="break-words">{r.reason}</p>
      {r.post && <div className="space-y-1 rounded-lg bg-black/20 p-2"><strong>{r.post.authorName}</strong><p className="break-words">{r.post.text}</p>{r.post.image && <img src={r.post.image} alt="Reported post" className="max-h-32 rounded object-contain" />}</div>}
      <div className="flex flex-wrap gap-2"><button disabled={busy} onClick={() => void review(r, false)} className="text-purple-300">{tr("Mark reviewed", "تمت المراجعة")}</button>
        <button disabled={busy} onClick={() => void review(r, true)} className="text-red-300">{tr("Remove post", "حذف المنشور")}</button></div>
    </div>)}
    {error && <p role="alert" className="text-xs text-red-300">{error}</p>}
  </section>;
}

