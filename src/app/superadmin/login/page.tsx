import { Metadata } from "next";
import SuperAdminLoginForm from "./login-form";
import { ThemeToggle } from "@/components/theme-toggle";

export const metadata: Metadata = {
  title: "Renta | Superadmin login",
};

export default async function SuperAdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const { callbackUrl } = await searchParams;
  const nextUrl =
    callbackUrl && callbackUrl.startsWith("/superadmin")
      ? callbackUrl
      : "/superadmin";

  return (
    <div className="relative flex min-h-dvh items-center justify-center bg-muted/40 px-4">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-md">
        <SuperAdminLoginForm callbackUrl={nextUrl} />
      </div>
    </div>
  );
}
