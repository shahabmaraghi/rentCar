"use server";

import { updateProfile } from "@/data-access/user";
import { actionClient } from "@/lib/safe-action";
import { profileUpdateSchema } from "@/schemas/user.schema";
import { revalidatePath } from "next/cache";

export const updateProfileAction = actionClient
  .inputSchema(profileUpdateSchema)
  .action(async ({ parsedInput }) => {
    const res = await updateProfile(parsedInput);

    revalidatePath("/dashboard/settings/profile");
    revalidatePath("/dashboard");

    return res;
  });
