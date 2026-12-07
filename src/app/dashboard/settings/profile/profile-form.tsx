"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useAction } from "next-safe-action/hooks";
import { toast } from "sonner";
import { profileUpdateSchema } from "@/schemas/user.schema";
import { updateProfileAction } from "./actions";
import { LoaderCircle } from "lucide-react";
import { useSession } from "next-auth/react";

type ProfileValues = z.infer<typeof profileUpdateSchema>;

export function ProfileForm({
  email,
  defaultValues,
}: {
  email: string;
  defaultValues: ProfileValues;
}) {
  const { update } = useSession();
  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileUpdateSchema),
    defaultValues,
  });

  const { execute, isPending } = useAction(updateProfileAction, {
    onError: ({ error }) => {
      toast.error("Could not save your profile.", {
        description:
          error.serverError?.error ||
          error.thrownError?.message ||
          "Please try again later.",
        richColors: true,
      });
    },
    onSuccess: async () => {
      const values = form.getValues();
      await update({
        firstName: values.firstName,
        lastName: values.lastName,
        phoneNumber: values.phoneNumber,
      });
      toast.success("Profile saved.", { richColors: true });
    },
  });

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit((values) => execute(values))}
        className="max-w-lg space-y-4"
      >
        <div>
          <h2 className="text-lg font-semibold">Profile</h2>
          <p className="text-sm text-muted-foreground">
            This name and phone number are used when you book a vehicle.
          </p>
        </div>
        <FormItem>
          <FormLabel>Email</FormLabel>
          <Input value={email} disabled />
          <FormDescription>Email stays with this account.</FormDescription>
        </FormItem>
        <FormField
          control={form.control}
          name="firstName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>First name</FormLabel>
              <FormControl>
                <Input {...field} disabled={isPending} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="lastName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Last name</FormLabel>
              <FormControl>
                <Input {...field} disabled={isPending} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="phoneNumber"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Phone number</FormLabel>
              <FormControl>
                <Input {...field} disabled={isPending} placeholder="0917..." />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" disabled={isPending}>
          {isPending && <LoaderCircle className="h-4 w-4 animate-spin" />}
          Save profile
        </Button>
      </form>
    </Form>
  );
}
