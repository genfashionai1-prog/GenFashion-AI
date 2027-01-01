import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation } from "wouter";
import {
  createUserWithEmailAndPassword, signInWithEmailAndPassword, GoogleAuthProvider,
  signInWithPopup, signInWithRedirect, getRedirectResult, sendPasswordResetEmail,
  sendEmailVerification, updateProfile, reload, signOut, onAuthStateChanged, getAdditionalUserInfo, type User,
} from "firebase/auth";
import { auth } from "@/lib/firebase";
import { safeReturnPath } from "@shared/return-path";
import { isPlatformAdmin } from "@shared/admin-identity";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ThemeToggle, useTheme } from "@/hooks/useTheme";
import { useTranslation } from "@/hooks/useTranslation";

let redirectResult: ReturnType<typeof getRedirectResult> | undefined;
function getPendingRedirect() { return redirectResult ??= getRedirectResult(auth); }
function GoogleIcon() {
  return <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
    <path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2.1H12v4h5.4a4.6 4.6 0 0 1-2 3v2.6h3.3c1.9-1.8 2.9-4.4 2.9-7.5Z" />
    <path fill="#34A853" d="M12 22c2.7 0 5-.9 6.7-2.5l-3.3-2.6c-.9.6-2.1 1-3.4 1-2.6 0-4.9-1.8-5.7-4.2H2.9v2.7A10 10 0 0 0 12 22Z" />
    <path fill="#FBBC05" d="M6.3 13.7a6 6 0 0 1 0-3.4V7.6H2.9a10 10 0 0 0 0 8.8l3.4-2.7Z" />
    <path fill="#EA4335" d="M12 6.1c1.5 0 2.8.5 3.9 1.5l2.9-2.9A9.7 9.7 0 0 0 12 2a10 10 0 0 0-9.1 5.6l3.4 2.7A6 6 0 0 1 12 6.1Z" />
  </svg>;
}
function EyeIcon({ visible }: { visible: boolean }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-5 w-5" aria-hidden="true">
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" />
    {visible && <path d="m3 3 18 18" />}
  </svg>;
}
export default function AuthScreen({ mode }: { mode: "signin" | "signup" }) {
  const t = useTranslation();
  const { language, setLanguage, setCurrentUserId, theme } = useTheme();
  const [, navigate] = useLocation();
  const ar = language === "arabic";
  const tr = (en: string, arabic: string) => ar ? arabic : en;
  const signup = mode === "signup";
  const [view, setView] = useState<"form" | "reset" | "verify">("form");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState<User | null>(null);
  const [syncPending, setSyncPending] = useState<{ user: User; name?: string; isNew: boolean } | null>(null);
  const returnTo = safeReturnPath(new URLSearchParams(window.location.search).get("next"));
  const [redirectAvailable, setRedirectAvailable] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const alive = useRef(true);
  const message = (err: unknown) => {
    const code = (err as { code?: string })?.code || "";
    const messages: Record<string, string> = {
      "auth/invalid-credential": tr("Email or password is incorrect.", "البريد أو كلمة المرور غير صحيحة."),
      "auth/wrong-password": tr("Email or password is incorrect.", "البريد أو كلمة المرور غير صحيحة."),
      "auth/user-not-found": tr("Email or password is incorrect.", "البريد أو كلمة المرور غير صحيحة."),
      "auth/email-already-in-use": tr("An account already uses this email. Try signing in.", "هذا البريد مستخدم. جرّب تسجيل الدخول."),
      "auth/account-exists-with-different-credential": tr("Use the sign-in method originally linked to this email.", "استخدم طريقة الدخول المرتبطة بهذا البريد."),
      "auth/weak-password": tr("Choose a stronger password that meets the password policy.", "اختر كلمة مرور أقوى توافق سياسة كلمات المرور."),
      "auth/invalid-email": tr("Enter a valid email address.", "أدخل بريداً إلكترونياً صالحاً."),
      "auth/user-disabled": tr("This account is disabled. Contact support.", "هذا الحساب معطل. تواصل مع الدعم."),
      "auth/too-many-requests": tr("Too many attempts. Please try again later.", "محاولات كثيرة. حاول لاحقاً."),
      "auth/network-request-failed": tr("Connection failed. Check your internet and retry.", "تعذر الاتصال. تحقق من الإنترنت وحاول مجدداً."),
      "auth/popup-closed-by-user": tr("Google sign-in was cancelled.", "تم إلغاء تسجيل الدخول عبر Google."),
      "auth/unauthorized-domain": tr("This domain is not authorized in Firebase. Contact the site administrator.", "هذا النطاق غير مصرح به في Firebase. تواصل مع مسؤول الموقع."),
      "auth/operation-not-allowed": tr("This sign-in method is not enabled. Contact support.", "طريقة الدخول غير مفعلة. تواصل مع الدعم."),
    };
    return messages[code] || tr("Something went wrong. Please try again.", "حدث خطأ. حاول مجدداً.");
  };
  async function finish(user: User, displayName?: string, isNewUser = false) {
    const label = displayName?.trim() || user.displayName || user.email?.split("@")[0] || "User";
    let needsOnboarding = isNewUser;
    let syncStatus = 0;
    try {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 15000);
      try {
        const sync = async (forceRefresh: boolean) => {
          const token = await user.getIdToken(forceRefresh);
          return fetch("/api/auth/profile", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
            body: JSON.stringify({ name: label }), signal: controller.signal });
        };
        let response = await sync(false);
        if (response.status === 401) response = await sync(true);
        syncStatus = response.status;
        if (!response.ok) {
          const detail = await response.json().catch(() => ({})) as { code?: string };
          if (detail.code === "firebase_auth_permission_required" || detail.code === "firestore_permission_required")
            syncStatus = -1;
          else if (detail.code === "firestore_api_disabled")
            syncStatus = -2;
          throw Error("Profile sync failed");
        }
        const result = await response.json();
        needsOnboarding = result.needsOnboarding === true;
      } finally { window.clearTimeout(timer); }
    } catch {
      setSyncPending({ user, name: displayName, isNew: isNewUser });
      setNotice(syncStatus === -2
        ? tr("Cloud Firestore API is disabled on project genfashionai-979d0. Enable it in Google Cloud Console and create a Firestore database, then restart the server.",
          "واجهة Cloud Firestore API معطّلة على المشروع genfashionai-979d0. فعّلها في Google Cloud Console وأنشئ قاعدة بيانات Firestore، ثم أعد تشغيل الخادم.")
        : syncStatus === -1
        ? tr("Firebase project access is not configured. A project administrator must grant the app service account Firebase Authentication Admin and Cloud Datastore User on project genfashionai-979d0, then restart the server.",
          "صلاحيات Firebase للمشروع غير مكتملة. على مسؤول المشروع منح حساب الخدمة دور Firebase Authentication Admin ودور Cloud Datastore User على المشروع genfashionai-979d0، ثم إعادة تشغيل الخادم.")
        : syncStatus === 401 || syncStatus === 403
        ? tr("Your session could not be verified. Sign out and sign in again.", "تعذر التحقق من الجلسة. سجّل الخروج ثم الدخول مجدداً.")
        : tr("Signed in, but the profile service is unavailable. Retry or contact support.", "تم الدخول، لكن خدمة الملف غير متاحة. أعد المحاولة أو تواصل مع الدعم."));
      return;
    }
    setSyncPending(null);
    setCurrentUserId(user.uid);
    const claims = await user.getIdTokenResult().catch(() => null);
    navigate(isPlatformAdmin(user.email, user.emailVerified, claims?.claims.admin) ? "/admin" : needsOnboarding
      ? "/profile/setup" + (returnTo ? "?next=" + encodeURIComponent(returnTo) : "")
      : returnTo || "/discover");
  }
  async function handleUser(user: User, displayName?: string, isNewUser = false) {
    if (!user.emailVerified) {
      setPending(user); setEmail(user.email || email); setView("verify");
      return;
    }
    await finish(user, displayName, isNewUser);
  }
  useEffect(() => {
    alive.current = true;
    const unsubscribe = onAuthStateChanged(auth, user => {
      if (user && !user.emailVerified && alive.current) { setPending(user); setEmail(user.email || ""); setView("verify"); }
    });
    getPendingRedirect().then(result => {
      if (result && alive.current && !lock.current) {
        lock.current = true; setBusy(true);
        handleUser(result.user, undefined, getAdditionalUserInfo(result)?.isNewUser === true).catch(err => setError(message(err))).finally(() => { lock.current = false; if (alive.current) setBusy(false); });
      }
    }).catch(err => { if (alive.current) setError(message(err)); });
    return () => { alive.current = false; unsubscribe(); };
    // The redirect result is consumed once per mounted auth screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown(c => Math.max(0, c - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);
  async function run(action: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError(""); setNotice("");
    try { await action(); } catch (err) { setError(message(err)); }
    finally { lock.current = false; setBusy(false); }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setNotice("");
    const normalized = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) { setError(tr("Enter a valid email address.", "أدخل بريداً إلكترونياً صالحاً.")); return; }
    if (view === "reset") {
      await run(async () => {
        try { await sendPasswordResetEmail(auth, normalized); }
        catch (err) { if ((err as { code?: string }).code !== "auth/user-not-found") throw err; }
        setNotice(tr("If an account exists, a reset link has been sent. Check your inbox and spam folder.", "إذا كان الحساب موجوداً فسيصلك رابط إعادة التعيين. تحقق من البريد والرسائل غير المرغوب فيها."));
      });
      return;
    }
    if (signup && name.trim().length < 2) { setError(tr("Enter your full name.", "أدخل اسمك الكامل.")); return; }
    if (!password || (signup && password.length < 8)) {
      setError(signup ? tr("Use at least 8 characters for your password.", "استخدم 8 أحرف على الأقل لكلمة المرور.") : tr("Enter your password.", "أدخل كلمة المرور.")); return;
    }
    if (signup && password !== confirm) { setError(tr("Passwords do not match.", "كلمتا المرور غير متطابقتين.")); return; }
    await run(async () => {
      if (signup) {
        const credential = await createUserWithEmailAndPassword(auth, normalized, password);
        try { await updateProfile(credential.user, { displayName: name.trim() }); } catch { /* Keep the new account usable. */ }
        setPending(credential.user); setView("verify"); setPassword(""); setConfirm("");
        try { await sendEmailVerification(credential.user); setCooldown(60); setNotice(tr("Verification email sent.", "تم إرسال رسالة التحقق.")); }
        catch { setError(tr("Account created. Send the verification email again.", "تم إنشاء الحساب. أعد إرسال رسالة التحقق.")); }
      } else {
        const credential = await signInWithEmailAndPassword(auth, normalized, password);
        await handleUser(credential.user);
      }
    });
  }
  function google() {
    void run(async () => {
      try {
        const result = await signInWithPopup(auth, new GoogleAuthProvider());
        await handleUser(result.user, undefined, getAdditionalUserInfo(result)?.isNewUser === true);
      } catch (err) {
        if ((err as { code?: string }).code === "auth/popup-blocked") {
          setRedirectAvailable(true);
          setNotice(tr("Your browser blocked the popup. You can continue using a redirect.", "منع المتصفح النافذة. يمكنك المتابعة عبر إعادة التوجيه."));
        } else throw err;
      }
    });
  }
  function resend() {
    if (!pending || cooldown) return;
    void run(async () => {
      await sendEmailVerification(pending); setCooldown(60);
      setNotice(tr("Verification email sent.", "تم إرسال رسالة التحقق."));
    });
  }
  function checkVerified() {
    if (!pending) return;
    void run(async () => {
      await reload(pending);
      if (!pending.emailVerified) { setNotice(tr("Email is not verified yet. Open the link in your inbox first.", "لم يتم التحقق بعد. افتح الرابط في بريدك أولاً.")); return; }
      await pending.getIdToken(true); await finish(pending, name, signup);
    });
  }
  function changeView(next: "form" | "reset") { setView(next); setError(""); setNotice(""); }
  return <div dir={ar ? "rtl" : "ltr"} className={"auth-screen min-h-screen bg-[#0b0b0e] px-5 py-16 text-white sm:px-8 " + (theme === "light" ? "auth-light" : "")}>
    <style>{".auth-light{background:#f7f5fb!important;color:#1d1925!important}.auth-light .auth-card{background:#fff!important;border-color:#ded9e8!important}.auth-light .auth-input{background:#fff!important;color:#1d1925!important;border-color:#d4cfdd!important}.auth-light .text-zinc-400,.auth-light .text-zinc-500{color:#625b6d!important}.auth-light .text-purple-300,.auth-light .text-purple-200{color:#7134bd!important}.auth-light .auth-card button:not(.bg-purple-600):not(.bg-purple-700){color:#312542!important;border-color:#d4cfdd!important}.auth-light .text-red-300{color:#a91b39!important}"}</style>
    <div className="mx-auto grid min-h-[70vh] max-w-5xl items-center gap-10 lg:grid-cols-2 lg:gap-20">
      <section className="max-w-lg">
        <p className="mb-4 text-xs font-bold uppercase tracking-[0.3em] text-purple-400">{signup ? t.signup.title : t.signin.signInButton}</p>
        <h1 className="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">{signup ? t.signup.title : t.signin.heading}</h1>
        <p className="mt-4 text-lg leading-relaxed text-zinc-400">{signup ? t.signup.subtitle : t.signin.subtitle}</p>
        <label className="mt-5 inline-flex items-center gap-2 text-sm text-zinc-400">
          <span className="sr-only">Language</span>
          <select value={language} onChange={e => setLanguage(e.target.value as typeof language)}
            className="rounded-full border border-white/15 bg-[#121216] px-3 py-2 text-white">
            <option value="english">English</option><option value="arabic">العربية</option>
            <option value="francais">Français</option><option value="chinese">中文</option><option value="espane">Español</option>
          </select>
        </label>
      </section>
      <section className="auth-card relative w-full max-w-md rounded-3xl border border-white/10 bg-[#111115] p-6 shadow-2xl shadow-purple-950/20 sm:p-8">
        <div className="mb-5 flex justify-end"><ThemeToggle /></div>
        {view === "form" && <>
          <Button type="button" variant="outline" disabled={busy} onClick={google}
            className="h-11 w-full gap-3 border-white/20 bg-transparent text-white hover:bg-white/10">
            <GoogleIcon /> {busy ? t.signin.connecting : t.signin.continueWithGoogle}
          </Button>
          {redirectAvailable && <Button type="button" disabled={busy} onClick={() => void run(async () => { await signInWithRedirect(auth, new GoogleAuthProvider()); })}
            className="mt-3 w-full bg-purple-700">{tr("Continue with redirect", "المتابعة بإعادة التوجيه")}</Button>}
          <div className="my-5 flex items-center gap-3"><span className="h-px flex-1 bg-white/10" /><span className="text-xs uppercase text-zinc-500">{t.signin.or}</span><span className="h-px flex-1 bg-white/10" /></div>
        </>}
        {error && <p role="alert" className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
        {notice && <p role="status" className="mb-4 rounded-xl border border-purple-500/30 bg-purple-500/10 p-3 text-sm text-purple-200">{notice}</p>}
        {syncPending && <Button disabled={busy} className="mb-4 w-full bg-purple-600" onClick={() => void run(() => finish(syncPending.user, syncPending.name, syncPending.isNew))}>
          {tr("Retry profile sync", "إعادة مزامنة الملف")}</Button>}
        {view === "verify" ? <div className="space-y-4">
          <h2 className="text-xl font-bold">{tr("Verify your email", "تحقق من بريدك")}</h2>
          <p className="text-sm text-zinc-400">{tr("Open the verification link sent to", "افتح رابط التحقق المرسل إلى")} <strong className="break-all text-white">{pending?.email || email}</strong>.</p>
          <Button disabled={busy} onClick={checkVerified} className="w-full bg-purple-600 hover:bg-purple-500">{tr("I have verified my email", "تحققت من بريدي")}</Button>
          <Button variant="outline" disabled={busy || cooldown > 0} onClick={resend} className="w-full border-white/20 bg-transparent text-white">
            {tr("Resend email", "إعادة الإرسال")}{cooldown > 0 ? " (" + cooldown + ")" : ""}
          </Button>
          <button type="button" className="text-sm text-purple-300" onClick={() => void run(async () => { await signOut(auth); setPending(null); setView("form"); })}>
            {tr("Use a different account", "استخدم حساباً آخر")}
          </button>
        </div> : <form onSubmit={submit} noValidate className="space-y-4">
          {view === "reset" && <><h2 className="text-xl font-bold">{tr("Reset password", "إعادة تعيين كلمة المرور")}</h2>
            <p className="text-sm text-zinc-400">{tr("Enter your email to request a reset link.", "أدخل بريدك لطلب رابط إعادة التعيين.")}</p></>}
          {signup && view === "form" && <div className="space-y-2">
            <Label htmlFor="auth-name">{t.signup.name}</Label>
            <Input id="auth-name" autoComplete="name" maxLength={100} value={name} onChange={e => setName(e.target.value)} placeholder={t.signup.namePlaceholder}
              className="auth-input h-11 border-white/15 bg-black/20 text-white" />
          </div>}
          <div className="space-y-2">
            <Label htmlFor="auth-email">{t.signin.emailLabel}</Label>
            <Input id="auth-email" type="email" autoComplete="email" autoCapitalize="none" spellCheck={false} value={email}
              onChange={e => setEmail(e.target.value)} placeholder="you@example.com" className="auth-input h-11 border-white/15 bg-black/20 text-white" />
          </div>
          {view === "form" && <>
            <div className="space-y-2">
              <Label htmlFor="auth-password">{t.signin.passwordLabel}</Label>
              <div className="relative">
                <Input id="auth-password" type={visible ? "text" : "password"} autoComplete={signup ? "new-password" : "current-password"}
                  value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" className="auth-input h-11 border-white/15 bg-black/20 pe-12 text-white" />
                <button type="button" aria-label={visible ? tr("Hide password", "إخفاء كلمة المرور") : tr("Show password", "إظهار كلمة المرور")}
                  onClick={() => setVisible(!visible)} className="absolute end-3 top-3 text-zinc-400 hover:text-white"><EyeIcon visible={visible} /></button>
              </div>
              {signup && <p className="text-xs text-zinc-400">{tr("Use at least 8 characters.", "استخدم 8 أحرف على الأقل.")}</p>}
            </div>
            {signup && <div className="space-y-2"><Label htmlFor="auth-confirm">{tr("Confirm password", "تأكيد كلمة المرور")}</Label>
              <Input id="auth-confirm" type={visible ? "text" : "password"} autoComplete="new-password" value={confirm} onChange={e => setConfirm(e.target.value)}
                className="auth-input h-11 border-white/15 bg-black/20 text-white" /></div>}
            {!signup && <div className="text-end"><button type="button" onClick={() => changeView("reset")} className="text-sm text-purple-300 hover:underline">{t.signin.forgotPassword}</button></div>}
          </>}
          <Button type="submit" disabled={busy} className="h-12 w-full bg-purple-600 font-bold text-white hover:bg-purple-500">
            {busy ? tr("Please wait…", "يرجى الانتظار…") : view === "reset" ? tr("Send reset link", "إرسال الرابط") : signup ? t.signup.button : t.signin.signInButton}
          </Button>
          {view === "reset" && <button type="button" onClick={() => changeView("form")} className="text-sm text-purple-300">{tr("Back to sign in", "العودة للدخول")}</button>}
        </form>}
        {view === "form" && <p className="mt-6 text-center text-sm text-zinc-400">
          {signup ? t.signup.already : t.signin.noAccount}{" "}
          <Link href={(signup ? "/signin" : "/signup") + (returnTo ? "?next=" + encodeURIComponent(returnTo) : "")} className="font-semibold text-purple-300 hover:underline">{signup ? t.signup.signin : t.signin.signUp}</Link>
        </p>}
      </section>
    </div>
  </div>;
}

