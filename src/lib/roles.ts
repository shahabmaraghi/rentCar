export function isAdmin(roles: unknown) {
  return Array.isArray(roles) && roles.includes("Admin");
}

export function isSuperAdmin(roles: unknown) {
  return Array.isArray(roles) && roles.includes("SuperAdmin");
}

export function safeCallbackUrl(value: string | undefined) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return "/dashboard";
  }

  return value;
}

export function postLoginPath(roles: unknown, callbackUrl?: string) {
  if (isAdmin(roles)) return "/dashboard";
  return safeCallbackUrl(callbackUrl);
}
