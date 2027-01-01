import CreatorPosts from "@/components/CreatorPosts";
﻿import { useRoute, Link } from "wouter";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { authFetch } from "@/lib/auth-fetch";
import { useTheme } from "@/hooks/useTheme";
import { Button } from "@/components/ui/button";
export default function PublicProfile() {
  const [, params] = useRoute("/u/:uid");
  const { language } = useTheme(), ar = language === "arabic";
  const tr = (en: string, arabic: string) => ar ? arabic : en;
  const uid = params?.uid;
  const { firebaseUser } = useAuth();
  const client = useQueryClient();
  const [notice, setNotice] = useState("");
  const social = useQuery({ queryKey: ["social-state", firebaseUser?.uid], enabled: !!firebaseUser,
    queryFn: async () => {
      const r = await authFetch("/api/social/state");
      if (!r.ok) throw Error();
      return r.json() as Promise<{ follows: string[] }>;
    } });
  async function follow() {
    if (!uid) return;
    try {
      const r = await authFetch("/api/social/follow/" + encodeURIComponent(uid), { method: "PUT",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ active: !social.data?.follows.includes(uid) }) });
      if (!r.ok) throw Error();
      await client.invalidateQueries({ queryKey: ["social-state"] });
      await client.invalidateQueries({ queryKey: ["social-feed"] });
      await client.invalidateQueries({ queryKey: ["public-profile", uid] });
      setNotice("");
    } catch { setNotice(tr("Could not update follow.", "تعذر تحديث المتابعة.")); }
  }
  const profile = useQuery({ queryKey: ["public-profile", uid], enabled: !!uid, queryFn: async () => {
    const res = await fetch("/api/profiles/" + encodeURIComponent(uid!));
    if (res.status === 404) return null;
    if (!res.ok) throw Error("Profile unavailable");
    return res.json() as Promise<{ displayName: string; bio: string; counts?: { posts: number; followers: number; following: number } }>;
  } });
  return <main dir={ar ? "rtl" : "ltr"} className="mx-auto min-h-[60vh] max-w-2xl px-4 py-16">
    {profile.isLoading ? <p>{tr("Loading…", "جارٍ التحميل…")}</p> : profile.isError ? <div><p>{tr("Could not load profile.", "تعذر تحميل الملف.")}</p>
      <Button onClick={() => profile.refetch()}>{tr("Retry", "إعادة المحاولة")}</Button></div> :
      !profile.data ? <div><p>{tr("This profile is private or unavailable.", "هذا الملف خاص أو غير متاح.")}</p>
        <Link href={"/social?author=" + encodeURIComponent(uid || "")} className="text-purple-400 underline">{tr("View public posts", "عرض المنشورات العامة")}</Link></div> :
      <section className="space-y-4 rounded-3xl border border-border bg-card p-8">
        <div className="grid h-16 w-16 place-items-center rounded-full bg-purple-600 text-2xl font-bold text-white">{profile.data.displayName[0]?.toUpperCase()}</div>
        <h1 className="text-3xl font-bold">{profile.data.displayName}</h1>
        <p className="whitespace-pre-wrap text-muted-foreground">{profile.data.bio || tr("No bio yet.", "لا توجد نبذة بعد.")}</p>
        {profile.data.counts && <div className="flex flex-wrap gap-4 text-sm">
          <span>{profile.data.counts.posts} {tr("Posts", "منشورات")}</span>
          <span>{profile.data.counts.followers} {tr("Followers", "متابعون")}</span>
          <span>{profile.data.counts.following} {tr("Following", "يتابع")}</span>
        </div>}
        {firebaseUser && firebaseUser.uid !== uid && <Button disabled={!social.isSuccess} onClick={() => void follow()}>{social.data?.follows.includes(uid!) ? tr("Unfollow", "إلغاء المتابعة") : tr("Follow", "متابعة")}</Button>}
        {firebaseUser?.uid === uid && <Link href="/profile" className="text-purple-400 underline">{tr("Edit profile", "تعديل الملف")}</Link>}
        {notice && <p role="alert">{notice}</p>}
        <Link href={"/social?author=" + encodeURIComponent(uid!)} className="block text-purple-400 underline">{tr("View posts", "عرض المنشورات")}</Link>
      </section>}
    {uid && (profile.data || (!profile.isLoading && !profile.isError)) && <CreatorPosts uid={uid} ar={ar} />}
    <Link href="/social" className="mt-5 inline-block text-purple-400 underline">{tr("Back to community", "العودة للمجتمع")}</Link>
  </main>;
}

