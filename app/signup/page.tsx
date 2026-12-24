import { Suspense } from "react";
import { AuthPage } from "@/components/auth-pages";
export default function Page() {
  return (
    <Suspense fallback={<p className="loading-text">Opening your music…</p>}>
      <AuthPage signup />
    </Suspense>
  );
}
