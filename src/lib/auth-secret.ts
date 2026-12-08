const NEXTAUTH_SECRET = "iYDnltA1zVih7wUUsyqRcyAaBpu7F8+qh6iapqhSHM0=";

export function authSecret() {
  return (
    process.env.NEXTAUTH_SECRET ||
    process.env.AUTH_SECRET ||
    process.env.JWT_SECRET ||
    NEXTAUTH_SECRET
  );
}
