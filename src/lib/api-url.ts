export function apiUrl(path: string) {
  const base = (
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api"
  ).replace(/\/$/, "");

  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}
