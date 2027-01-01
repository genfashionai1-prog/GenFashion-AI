import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { onIdTokenChanged, type User } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { isPlatformAdmin } from "@shared/admin-identity";

export type UserRole = "admin" | "user";
interface AuthContextValue {
  firebaseUser: User | null; role: UserRole | null; loading: boolean;
  isAdmin: boolean; getIdToken: () => Promise<string | null>;
}
const AuthContext = createContext<AuthContextValue>({
  firebaseUser: null, role: null, loading: true, isAdmin: false, getIdToken: async () => null,
});
export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let generation = 0;
    const unsubscribe = onIdTokenChanged(auth, async user => {
      const current = ++generation;
      setLoading(true);
      setRole(null);
      // Password accounts must verify their address before entering the app.
      const verified = user?.emailVerified ? user : null;
      setFirebaseUser(verified);
      if (verified) {
        try {
          const token = await verified.getIdTokenResult();
          if (current === generation) setRole(isPlatformAdmin(verified.email, verified.emailVerified, token.claims.admin) ? "admin" : "user");
        } catch { if (current === generation) setRole("user"); }
      }
      if (current === generation) setLoading(false);
    });
    return () => { generation++; unsubscribe(); };
  }, []);
  const getIdToken = async () => {
    try { return firebaseUser ? await firebaseUser.getIdToken() : null; } catch { return null; }
  };
  return <AuthContext.Provider value={{ firebaseUser, role, loading, isAdmin: role === "admin", getIdToken }}>{children}</AuthContext.Provider>;
}
export function useAuth() { return useContext(AuthContext); }

