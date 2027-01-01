import { useEffect } from "react";

const STYLE_ADVISOR_URL = import.meta.env.VITE_STYLE_ADVISOR_URL || "http://localhost:4173";

export default function ProfileRedirect() {
  useEffect(() => {
    window.location.href = `${STYLE_ADVISOR_URL}/profile`;
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-6 py-20 text-foreground">
      <div className="max-w-xl text-center">
        <h1 className="text-3xl font-serif mb-4">Redirecting to your Style Advisor profile…</h1>
        <p className="text-base text-muted-foreground mb-6">
          If you are not redirected automatically, click the button below.
        </p>
        <a
          href={`${STYLE_ADVISOR_URL}/profile`}
          className="inline-flex items-center justify-center rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white hover:bg-primary/90 transition"
        >
          Go to Style Advisor profile
        </a>
      </div>
    </div>
  );
}
