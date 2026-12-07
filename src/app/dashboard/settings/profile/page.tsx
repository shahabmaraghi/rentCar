import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Metadata } from "next";
import { ProfileForm } from "./profile-form";

export const metadata: Metadata = {
  title: "Renta | Settings | Profile",
};

const ProfilePage = async () => {
  const session = await getServerSession(authOptions);

  if (!session?.user.id) {
    redirect("/login");
  }

  return (
    <ProfileForm
      email={session.user.email ?? ""}
      defaultValues={{
        firstName: session.user.firstName ?? "",
        lastName: session.user.lastName ?? "",
        phoneNumber: session.user.phoneNumber ?? "",
      }}
    />
  );
};

export default ProfilePage;
