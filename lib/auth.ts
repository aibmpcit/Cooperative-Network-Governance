import "server-only";
import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { authConfig, SESSION_MS } from "./auth.config";
import { prisma } from "./prisma";
import { loginSchema } from "./schemas";
import { writeAudit } from "./server/audit";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 10;

export type SignInCode = "invalid" | "inactive" | "removed" | "locked";
class SignInError extends CredentialsSignin {
  constructor(code: SignInCode) {
    super();
    this.code = code;
  }
}

// Compared against when the account does not exist, so both cases take the same time.
const DUMMY_HASH = bcrypt.hashSync("no-such-account", 12);

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: { identifier: {}, password: {} },
      async authorize(raw) {
        const input = loginSchema.safeParse(raw);
        if (!input.success) throw new SignInError("invalid");
        const { identifier, password } = input.data;
        const user = await prisma.user.findFirst({ where: { OR: [{ username: identifier }, { email: identifier }] } });
        const fail = async (code: SignInCode, description: string): Promise<never> => {
          await writeAudit(prisma, user, { action: "FAILED_LOGIN", module: "Auth", description });
          throw new SignInError(code);
        };

        if (user) {
          const since = new Date(Math.max(Date.now() - WINDOW_MS, user.lastLoginAt?.getTime() ?? 0));
          const failures = await prisma.auditLog.count({ where: { userId: user.id, action: "FAILED_LOGIN", createdAt: { gt: since } } });
          if (failures >= MAX_FAILURES) throw new SignInError("locked");
        }
        const matches = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
        if (!user || !matches) return fail("invalid", `Failed sign-in attempt for “${identifier}”`);
        if (user.deletedAt) return fail("removed", `Sign-in blocked for deleted account “${user.username}”`);
        if (user.status !== "ACTIVE") return fail("inactive", `Sign-in blocked for inactive account “${user.username}”`);

        await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
        await writeAudit(prisma, user, { action: "LOGIN", module: "Auth", description: "Signed in" });
        return { id: user.id, sessionVersion: user.sessionVersion };
      },
    }),
  ],
  events: {
    async signOut(message) {
      const token = "token" in message ? message.token : null;
      if (!token?.uid) return;
      const user = await prisma.user.findUnique({ where: { id: token.uid } });
      const expired = Date.now() >= (token.loginAt ?? 0) + SESSION_MS - 5000;
      await writeAudit(prisma, user, { action: "LOGOUT", module: "Auth", description: expired ? "Session expired (8-hour limit)" : "Signed out" });
    },
  },
});
