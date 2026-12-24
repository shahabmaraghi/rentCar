import { Metadata } from "next";
import CustomPageForm from "../custom-page-form";

export const metadata: Metadata = {
  title: "Renta | Create new page",
};

export default function NewCustomPage() {
  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold">Create new page</h1>
        <p className="text-muted-foreground">
          Choose a custom URL, then add HTML or plain text content.
        </p>
      </div>
      <CustomPageForm />
    </div>
  );
}
