import { Metadata } from "next";
import RegisterForm from "./register-form";
import { safeCallbackUrl } from "@/lib/roles";

export const metadata: Metadata = {
  title: "Renta | Register",
};

const RegisterPage = async ({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) => {
  const { callbackUrl } = await searchParams;

  return (
    <div className="w-full flex flex-col items-center justify-center">
      <div className="w-full max-w-lg p-2">
        <RegisterForm
          callbackUrl={callbackUrl ? safeCallbackUrl(callbackUrl) : undefined}
        />
      </div>
    </div>
  );
};

export default RegisterPage;
