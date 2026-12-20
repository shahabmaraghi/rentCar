import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { isSuperAdmin } from "@/lib/roles";

export async function getSuperAdminSession() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id || !isSuperAdmin(session.user.roles)) {
    return null;
  }

  return session;
}

export async function requireSuperAdmin() {
  const session = await getSuperAdminSession();

  if (!session) {
    throw new Error("Superadmin access required.");
  }

  return session;
}
