import { apiUrl } from "@/lib/api-url";
import { authOptions } from "@/lib/auth";
import { ActionError } from "@/lib/safe-action";
import { userLoginSchema, userRegistrationSchema } from "@/schemas/user.schema";
import {
  PasswordUpdateParams,
  User,
  UserLoginResponse,
  UserStats,
} from "@/types/user.type";
import { getServerSession } from "next-auth";
import z from "zod";

export const loginUser = async (
  userData: z.infer<typeof userLoginSchema>
): Promise<UserLoginResponse> => {
  const res = await fetch(await apiUrl("/auth/login"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(userData),
  });

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(errorText || "Authentication failed");
  }

  const data: UserLoginResponse = await res.json();

  return data;
};

export const registerUser = async (
  userData: z.infer<typeof userRegistrationSchema>
): Promise<void> => {
  const res = await fetch(await apiUrl("/auth/register"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(userData),
  });

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(errorText || "Registration failed");
  }

  // No need to parse response body since API returns no content
  return;
};

export const getAllUsers = async (): Promise<User[]> => {
  const session = await getServerSession(authOptions);

  if (!session || !session.user?.token) {
    throw new Error("Unauthorized: No session or access token found");
  }

  const res = await fetch(await apiUrl("/User"), {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.user.token}`,
    },
  });

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(errorText || "Failed to fetch users");
  }

  const data: User[] = await res.json();
  return data;
};

export const updateProfile = async (data: {
  firstName: string;
  lastName: string;
  phoneNumber: string;
}): Promise<{ ok: boolean }> => {
  const session = await getServerSession(authOptions);

  if (!session || !session.user?.token || !session.user.id) {
    throw new Error("Unauthorized: No session or access token found");
  }

  const res = await fetch(await apiUrl(`/User/${session.user.id}/profile`), {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.user.token}`,
    },
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(errorText || "Failed to update profile");
  }

  return { ok: true };
};

export const updateBusinessCoordinates = async (
  businessCoordinatesString: string
): Promise<{ ok: boolean }> => {
  const session = await getServerSession(authOptions);

  if (!session || !session.user?.token) {
    throw new Error("Unauthorized: No session or access token found");
  }

  const res = await fetch(
    await apiUrl(`/User/${session.user.id}/update-business-coordinates`),
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.user.token}`,
      },
      body: JSON.stringify({ businessCoordinates: businessCoordinatesString }),
    }
  );

  if (!res.ok) {
    const errorText = await res.text();

    throw new Error(errorText || "Failed to fetch users");
  }

  return { ok: true };
};

export const getUserStats = async (
  userId: string | undefined
): Promise<UserStats> => {
  const session = await getServerSession(authOptions);

  if (!session || !session.user?.token || !userId) {
    throw new Error("Unauthorized: No session or access token found");
  }

  const res = await fetch(
    await apiUrl(`/User/${userId}/stats`),
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.user.token}`,
      },
    }
  );

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(errorText || "Failed to fetch user stats");
  }

  return res.json();
};

export const updateUserPassword = async (
  data: PasswordUpdateParams
): Promise<{ ok: boolean }> => {
  const session = await getServerSession(authOptions);

  if (!session || !session.user?.token) {
    throw new Error("Unauthorized: No session or access token found");
  }

  const res = await fetch(
    await apiUrl(`/User/${data.userId}/update-password`),
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.user.token}`,
      },
      body: JSON.stringify({
        newPassword: data.newPassword,
        currentPassword: data.currentPassword,
      }),
    }
  );

  if (!res.ok) {
    const errorData = await res.json().catch(() => null);

    throw new ActionError(
      errorData?.message || "Password change failed.",
      res.status
    );
  }

  return { ok: true };
};
