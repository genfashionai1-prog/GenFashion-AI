import { useInfiniteQuery } from "@tanstack/react-query";
import { Link } from "wouter";

type Post = { id: string; text: string; image: string | null; likes: number; comments: number };
export default function CreatorPosts({ uid, ar }: { uid: string; ar: boolean }) {
  const tr = (en: string, arabic: string) => ar ? arabic : en;
  const posts = useInfiniteQuery({
    queryKey: ["creator-posts", uid], initialPageParam: "",
    queryFn: async ({ pageParam }) => {
      const url = "/api/social/creators/" + encodeURIComponent(uid) + "/posts" +
        (pageParam ? "?cursor=" + encodeURIComponent(pageParam) : "");
      const r = await fetch(url);
      if (!r.ok) throw Error();
      return r.json() as Promise<{ posts: Post[]; next: string | null }>;
    },
    getNextPageParam: last => last.next || undefined,
  });
  const items = posts.data?.pages.flatMap(p => p.posts) || [];
  return <section className="mt-6 space-y-4">
    <h2 className="text-2xl font-bold">{tr("Fashion posts", "منشورات الأزياء")}</h2>
    {posts.isLoading && <p>{tr("Loading posts…", "جار تحميل المنشورات…")}</p>}
    {posts.isError && <button onClick={() => void posts.refetch()} className="text-purple-400">{tr("Retry loading posts", "إعادة تحميل المنشورات")}</button>}
    {!posts.isLoading && !posts.isError && !items.length && <p className="text-muted-foreground">{tr("No posts yet.", "لا توجد منشورات بعد.")}</p>}
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{items.map(p =>
      <Link key={p.id} href={"/social?post=" + p.id} className="overflow-hidden rounded-xl border border-border bg-card">
        {p.image ? <img src={p.image} alt={p.text.slice(0, 100)} loading="lazy" className="aspect-square w-full object-cover" /> :
          <div className="flex aspect-square items-center justify-center bg-gradient-to-br from-purple-900 to-indigo-950 p-3 text-sm text-white"><span className="line-clamp-5">{p.text}</span></div>}
        <div className="p-2 text-xs text-muted-foreground">{tr("Likes", "إعجابات")} {p.likes} · {tr("Comments", "تعليقات")} {p.comments}</div>
      </Link>)}</div>
    {posts.hasNextPage && <button disabled={posts.isFetchingNextPage} onClick={() => void posts.fetchNextPage()} className="text-purple-400">{tr("Load more", "المزيد")}</button>}
  </section>;
}
