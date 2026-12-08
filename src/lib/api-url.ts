function joinApi(base: string, path: string) {
  const suffix = path.startsWith("/") ? path : `/${path}`;
  return `${base.replace(/\/$/, "")}${suffix}`;
}

export async function apiUrl(path: string) {
  const configured = process.env.NEXT_PUBLIC_API_URL;
  if (configured) return joinApi(configured, path);

  if (typeof window !== "undefined") {
    return joinApi(`${window.location.origin}/api`, path);
  }

  try {
    const { headers } = await import("next/headers");
    const headerList = await headers();
    const host = headerList.get("x-forwarded-host") ?? headerList.get("host");
    if (host) {
      const proto = headerList.get("x-forwarded-proto") ?? "http";
      return joinApi(`${proto}://${host}/api`, path);
    }
  } catch {
    // Called outside a request. Fall through to the local default.
  }

  const port = process.env.PORT || "3000";
  return joinApi(`http://localhost:${port}/api`, path);
}
