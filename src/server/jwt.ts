import jwt from "jsonwebtoken";
import { authSecret } from "@/lib/auth-secret";

const secret = process.env.JWT_SECRET || authSecret();
const issuer = process.env.JWT_ISSUER || "renta";
const audience = process.env.JWT_AUDIENCE || "renta";

export type AuthPayload = {
  id: string;
  email: string;
  roles: string[];
};

export function signToken(user: AuthPayload) {
  return jwt.sign({ email: user.email, roles: user.roles }, secret, {
    subject: user.id,
    expiresIn: "7d",
    issuer,
    audience,
  });
}

export function verifyToken(token: string): AuthPayload | null {
  try {
    const decoded = jwt.verify(token, secret, { issuer, audience });

    if (typeof decoded === "string" || !decoded.sub) return null;

    const roles = Array.isArray(decoded.roles)
      ? decoded.roles.map(String)
      : [];

    return {
      id: decoded.sub,
      email: String(decoded.email ?? ""),
      roles,
    };
  } catch {
    return null;
  }
}
