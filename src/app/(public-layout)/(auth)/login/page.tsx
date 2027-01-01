import { Metadata } from "next";
import LoginForm from "./login-form";
import { safeCallbackUrl } from "@/lib/roles";
import {
  UAE_PASS_INELIGIBLE,
  UAE_PASS_LOGIN_CANCELLED,
  UAE_PASS_STAGING_NOTICE,
  isUaePassStaging,
} from "@/server/uaepass";

export const metadata: Metadata = {
  title: "Renta | Login",
};

const LoginPage = async ({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; uaepass?: string }>;
}) => {
  const { callbackUrl, uaepass } = await searchParams;
  const notice =
    uaepass === "cancelled"
      ? UAE_PASS_LOGIN_CANCELLED
      : uaepass === "ineligible"
        ? UAE_PASS_INELIGIBLE
        : uaepass === "failed"
          ? "UAE PASS could not complete the login. Try again."
          : undefined;

  return (
    <div className="w-full flex flex-col items-center justify-center">
      <div className="w-full max-w-lg p-2">
        <LoginForm
          callbackUrl={safeCallbackUrl(callbackUrl)}
          notice={notice}
          stagingNotice={isUaePassStaging() ? UAE_PASS_STAGING_NOTICE : undefined}
        />
      </div>
    </div>
  );
};

export default LoginPage;
