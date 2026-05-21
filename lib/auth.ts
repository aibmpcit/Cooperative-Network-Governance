import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        login: { label: "Username or Email", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.login || !credentials?.password) {
          return null;
        }

        const login = credentials.login as string;
        const password = credentials.password as string;

        const user = await prisma.user.findFirst({
          where: {
            OR: [{ username: login }, { email: login }],
            status: "ACTIVE",
            deletedAt: null,
          },
          include: { role: true },
        });

        if (!user) return null;

        const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
        if (!isPasswordValid) return null;

        return {
          id: String(user.id),
          name: user.fullName,
          email: user.email,
          role: user.role.name,
          username: user.username,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = (user as any).role;
        token.username = (user as any).username;
        token.id = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).role = token.role;
        (session.user as any).username = token.username;
        (session.user as any).id = token.id;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
    maxAge: 8 * 60 * 60, // 8 hours
  },
  events: {
    async signIn({ user }) {
      if (user?.id) {
        try {
          await prisma.auditLog.create({
            data: {
              userId: Number(user.id),
              actionType: "LOGIN",
              module: "Authentication",
              description: `User ${(user as any).username || user.email} logged in`,
            },
          });
        } catch (error) {
          console.error("Failed to log login action:", error);
        }
      }
    },
    async signOut({ token }) {
      if (token?.id) {
        try {
          await prisma.auditLog.create({
            data: {
              userId: Number(token.id),
              actionType: "LOGOUT",
              module: "Authentication",
              description: `User logged out`,
            },
          });
        } catch (error) {
          console.error("Failed to log logout action:", error);
        }
      }
    },
  },
  secret: process.env.AUTH_SECRET,
});
