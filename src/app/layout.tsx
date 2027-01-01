import type { Metadata } from "next";
import { Outfit } from "next/font/google";
import "@/styles/globals.css";
import { ThemeProvider } from "@/providers/theme-provider";
import { AuthProvider } from "@/providers/session-provider";
import { Toaster } from "@/components/ui/sonner";
import { getLandingPageContent } from "@/lib/cms";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"],
});

export async function generateMetadata(): Promise<Metadata> {
  const content = await getLandingPageContent();
  return {
    title: content.seo.title,
    description: content.seo.description,
    icons: {
      icon: [
        { url: "/histun-favicon.png?v=histun", type: "image/png", sizes: "32x32" },
        { url: "/histun-favicon-48.png?v=histun", type: "image/png", sizes: "48x48" },
      ],
      shortcut: "/histun-favicon.png?v=histun",
      apple: "/histun-apple-icon.png?v=histun",
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${outfit.className} antialiased`}>
        <AuthProvider>
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            <div className="flex-1">{children}</div>
          </ThemeProvider>
          <Toaster />
        </AuthProvider>
      </body>
    </html>
  );
}
