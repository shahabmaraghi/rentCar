"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { postLoginPath } from "@/lib/roles";

export function CompleteUaePassLogin() {
  const params = useSearchParams();
  const router = useRouter();
  const [message, setMessage] = useState("Signing you in with UAE PASS…");

  useEffect(() => {
    const ticket = params.get("ticket");
    const requestedNext = params.get("next") ?? undefined;
    if (!ticket) {
      router.replace("/login?uaepass=failed");
      return;
    }

    let active = true;
    signIn("uaepass", { ticket, redirect: false }).then(async (result) => {
      if (!active) return;
      if (!result || result.error) {
        setMessage("UAE PASS could not complete the login.");
        router.replace("/login?uaepass=failed");
        return;
      }
      const sessionResponse = await fetch("/api/auth/session");
      const session = await sessionResponse.json();
      if (!active) return;
      router.replace(postLoginPath(session?.user?.roles, requestedNext));
      router.refresh();
    });

    return () => {
      active = false;
    };
  }, [params, router]);

  return <p className="text-sm text-muted-foreground">{message}</p>;
}
