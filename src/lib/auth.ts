import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { loginUser } from "@/data-access/user";
import { authSecret } from "@/lib/auth-secret";
import { consumeUaePassTicket } from "@/server/uaepass";

export const authOptions: NextAuthOptions = {
  secret: authSecret(),
  session: {
    strategy: "jwt",
  },
  providers: [
    CredentialsProvider({
      id: "user",
      name: "user",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },

      async authorize(credentials) {
        try {
          if (!credentials?.email || !credentials?.password) return null;

          const existingUser = await loginUser({
            email: credentials.email,
            password: credentials.password,
          });

          if (!existingUser) throw { error: true };

          return {
            ...existingUser,
          };
        } catch (error) {
          throw error;
        }
      },
    }),
    CredentialsProvider({
      id: "uaepass",
      name: "UAE PASS",
      credentials: {
        ticket: { label: "Ticket", type: "text" },
      },
      async authorize(credentials) {
        if (!credentials?.ticket) return null;
        return consumeUaePassTicket(credentials.ticket);
      },
    }),
    CredentialsProvider({
      id: "superadmin",
      name: "superadmin",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        const existingUser = await loginUser({
          email: credentials.email,
          password: credentials.password,
        });

        if (!existingUser?.roles?.includes("SuperAdmin")) {
          throw new Error("This account cannot access the superadmin panel.");
        }

        return existingUser;
      },
    }),
  ],
  callbacks: {
    jwt: async ({ user, token, trigger, session }) => {
      if (user) {
        // When the user signs in, attach the accessToken and other claims
        token.accessToken = user.accessToken;

        token.roles = user.roles;

        return {
          ...token,
          ...user,
        };
      }

      if (trigger === "update" && session) {
        const next =
          typeof session === "object" && session !== null && "user" in session
            ? session.user
            : session;

        return { ...token, ...next };
      }

      return token;
    },
    session: async ({ session, token }) => {
      session.user.id = token.sub; // Maps to ClaimTypes.NameIdentifier
      session.user.roles = token.roles; // Add roles to session
      //   session.accessToken = token.accessToken;

      return {
        ...session,

        user: {
          ...session.user,
          ...token,
        },
      };
    },
  },
};
