function joinApi(base: string, path: string) {
  const suffix = path.startsWith("/") ? path : `/${path}`;
  return `${base.replace(/\/$/, "")}${suffix}`;
}

async function currentApiBase() {
  if (typeof window !== "undefined") {
    return `${window.location.origin}/api`;
  }

  try {
    const { headers } = await import("next/headers");
    const headerList = await headers();
    const forwardedHost = headerList.get("x-forwarded-host")?.split(",")[0]?.trim();
    const host = forwardedHost || headerList.get("host")?.trim();
    if (host) {
      const forwardedProto = headerList.get("x-forwarded-proto")?.split(",")[0]?.trim();
      const proto =
        forwardedProto ||
        (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
      return `${proto}://${host}/api`;
    }
  } catch {
    // Called outside a request. Fall through to the configured or local default.
  }

  return null;
}

export async function apiUrl(path: string) {
  const current = await currentApiBase();
  if (current) return joinApi(current, path);

  const configured = process.env.NEXT_PUBLIC_API_URL;
  if (configured) return joinApi(configured, path);

  const port = process.env.PORT || "3000";
  return joinApi(`http://localhost:${port}/api`, path);
}
