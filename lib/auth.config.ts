import type { NextAuthConfig } from "next-auth";

export const SESSION_MS = 8 * 60 * 60 * 1000;

/** Session settings for the sign-in setup in lib/auth.ts. */
export const authConfig = {
  trustHost: true,
  pages: { signIn: "/login" },
  // The 8-hour limit is enforced from loginAt in lib/server/session.ts. The cookie outlives it
  // slightly so the automatic sign-out can still be written to the audit trail.
  session: { strategy: "jwt", maxAge: SESSION_MS / 1000 + 15 * 60 },
  providers: [],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.uid = user.id;
        token.sessionVersion = user.sessionVersion;
        token.loginAt = Date.now();
      }
      return token;
    },
    session({ session, token }) {
      session.uid = token.uid;
      session.sessionVersion = token.sessionVersion;
      session.loginAt = token.loginAt;
      return session;
    },
  },
} satisfies NextAuthConfig;
