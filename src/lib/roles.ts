export function isAdmin(roles: unknown) {
  return Array.isArray(roles) && roles.includes("Admin");
}

export function safeCallbackUrl(value: string | undefined) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return "/dashboard";
  }

  return value;
}
