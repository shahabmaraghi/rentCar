"use client";
import { useState } from "react";
import { toast } from "sonner";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { CloudUpload, LoaderCircle, Paperclip } from "lucide-react";
import {
  FileInput,
  FileUploader,
  FileUploaderContent,
  FileUploaderItem,
} from "@/components/ui/file-upload";
import { vehicleCreationSchema } from "@/schemas/vehicle.schema";
import { useAction } from "next-safe-action/hooks";
import { createVehicleAction } from "./actions";
import { useRouter } from "next/navigation";
import { VehiclePricingFields } from "@/components/vehicle-pricing-fields";

export default function VehicleCreationForm({
  userId,
}: {
  userId: string | undefined;
}) {
  const [files, setFiles] = useState<File[] | null>(null);

  const dropZoneConfig = {
    maxFiles: 1,
    maxSize: 1024 * 1024 * 4,
    multiple: false,
    accept: {
      "image/jpeg": [],
      "image/png": [],
      "image/webp": [],
    },
  };

  const router = useRouter();

  const form = useForm<z.infer<typeof vehicleCreationSchema>>({
    resolver: zodResolver(vehicleCreationSchema),
    defaultValues: {
      modelName: "",
      type: "", // Default to car
      color: "",
      description: "",
      plateNumber: "",
      ownerId: userId, // This should be set to the current user's ID
      dailyRateAed: "180",
      depositAed: "1000",
      includedKmPerDay: "250",
      extraKmRateAed: "2",
      lateFeePerHourAed: "50",
      fuelUnitPriceAed: "20",
      vehicleImageFile: undefined,
    },
  });

  const { execute, isPending } = useAction(createVehicleAction, {
    onError: ({ error }) => {
      console.error("Vehicle creation failed:", error);

      toast.error("Oops! Something went wrong.", {
        description: error.thrownError?.message || "Please try again later.",
        richColors: true,
      });
    },
    onSuccess: () => {
      toast.success("Success!", {
        description: "Your vehicle has been added successfully.",
        richColors: true,
      });

      // router.replace("/confirm-email");
      router.replace("/dashboard/vehicles");
    },
  });

  const onSubmit = async (values: z.infer<typeof vehicleCreationSchema>) => {
    try {
      const finalValues = {
        ...values,
        vehicleImageFile: files ? files[0] : undefined, // Use the first file if available
      };

      execute(finalValues);
    } catch (error) {
      toast.error("Something went wrong", {
        richColors: true,
        description: `Try again later. Error: ${error}`,
      });

      console.error(error);
    }
  };

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="space-y-8 max-w-screen-lg mx-auto py-10"
      >
        <FormField
          control={form.control}
          name="modelName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Model Name</FormLabel>
              <FormControl>
                <Input
                  placeholder="Your Vehicle's Model Name"
                  type="text"
                  {...field}
                />
              </FormControl>
              <FormDescription>
                What&lsquo;s the Model Name of your vehicle?
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="type"
          render={({ field }) => (
            <FormItem className="space-y-3">
              <FormLabel>Vehicle Type</FormLabel>
              <FormControl>
                <RadioGroup
                  onValueChange={field.onChange}
                  className="flex flex-col space-y-1"
                >
                  {["Car", "Motorcycle"].map((option, index) => (
                    <FormItem
                      className="flex items-center space-x-3 space-y-0"
                      key={index}
                    >
                      <FormControl>
                        <RadioGroupItem value={index.toString()} />
                      </FormControl>
                      <FormLabel className="font-normal">{option}</FormLabel>
                    </FormItem>
                  ))}
                </RadioGroup>
              </FormControl>
              <FormDescription>Is it a Car or Motorcyle?</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="color"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Color</FormLabel>
              <FormControl>
                <Input placeholder="e.g. Red" type="text" {...field} />
              </FormControl>
              <FormDescription>
                What&lsquo;s the color of your vehicle?
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="plateNumber"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Plate Number</FormLabel>
              <FormControl>
                <Input
                  placeholder="e.g. Your vehicle's plate number"
                  type="text"
                  {...field}
                />
              </FormControl>
              <FormDescription>
                Kindly provide your vehicle&lsquo;s plate number.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="e.g. Super gas efficient"
                  className="resize-none"
                  {...field}
                />
              </FormControl>
              <FormDescription>Describe your vehicle</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <VehiclePricingFields control={form.control} />

        <FormField
          control={form.control}
          name="vehicleImageFile"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Upload an Image</FormLabel>
              <FormControl>
                <FileUploader
                  value={files}
                  onValueChange={setFiles}
                  dropzoneOptions={dropZoneConfig}
                  className="relative bg-background rounded-lg p-2"
                >
                  <FileInput
                    id="fileInput"
                    className="outline-dashed outline-1 outline-slate-500"
                  >
                    <div className="flex items-center justify-center flex-col p-8 w-full ">
                      <CloudUpload className="text-muted-foreground w-10 h-10" />
                      <p className="mb-1 text-sm text-muted-foreground">
                        <span className="font-semibold">Click to upload</span>
                        &nbsp; or drag and drop
                      </p>
                      <p className="text-xs text-muted-foreground">
                        PNG or JPG
                      </p>
                    </div>
                  </FileInput>
                  <FileUploaderContent>
                    {files &&
                      files.length > 0 &&
                      files.map((file, i) => (
                        <FileUploaderItem key={i} index={i}>
                          <Paperclip className="h-4 w-4 stroke-current" />
                          <span>{file.name}</span>
                        </FileUploaderItem>
                      ))}
                  </FileUploaderContent>
                </FileUploader>
              </FormControl>
              <FormDescription>Select a file to upload.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button
          type="submit"
          className="self-stretch flex gap-2"
          disabled={isPending}
        >
          {isPending && <LoaderCircle className="h-4 w-4 animate-spin" />}
          Add Vehicle
        </Button>
      </form>
    </Form>
  );
}
