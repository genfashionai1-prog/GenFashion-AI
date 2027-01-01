import { useAuth } from "@/hooks/useAuth";
import { Redirect } from "wouter";
import { Loader2, ShieldAlert } from "lucide-react";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: "admin" | "user";
}

export default function ProtectedRoute({ children, requiredRole = "admin" }: ProtectedRouteProps) {
  const { firebaseUser, role, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  // Not logged in
  if (!firebaseUser) {
    return <Redirect to={"/signin?next=" + encodeURIComponent(window.location.pathname + window.location.search + window.location.hash)} />;
  }

  // Logged in but wrong role
  if (requiredRole === "admin" && role !== "admin") {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4 text-center px-4">
        <div className="w-16 h-16 rounded-full bg-red-500/10 flex items-center justify-center">
          <ShieldAlert className="w-8 h-8 text-red-500" />
        </div>
        <h2 className="text-2xl font-bold">403 — Access Denied</h2>
        <p className="text-muted-foreground max-w-md">
          You don't have permission to access the admin area. This page is restricted to administrators only.
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
