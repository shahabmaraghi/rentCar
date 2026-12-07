import { Suspense } from "react";
import { CompleteUaePassLogin } from "./complete";

export default function UaePassLoginPage() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center p-6">
      <Suspense fallback={<p className="text-sm text-muted-foreground">Signing you in with UAE PASS…</p>}>
        <CompleteUaePassLogin />
      </Suspense>
    </div>
  );
}
