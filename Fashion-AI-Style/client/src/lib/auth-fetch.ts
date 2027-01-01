import { auth } from "@/lib/firebase";
export async function authFetch(url: string, options: RequestInit = {}) {
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user?.emailVerified) throw new Error("Sign in required");
  const headers = new Headers(options.headers);
  headers.set("Authorization", "Bearer " + await user.getIdToken());
  return fetch(url, { ...options, headers });
}
