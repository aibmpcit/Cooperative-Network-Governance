import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "@prisma/client";
import { connectionOptions } from "./db-url";

const store = globalThis as unknown as { bmpcOisPrisma?: PrismaClient };

export const prisma =
  store.bmpcOisPrisma ??
  new PrismaClient({
    // MySQL 8 signs passwords with the server's public key; allow fetching it on the local network.
    adapter: new PrismaMariaDb({ ...connectionOptions(), allowPublicKeyRetrieval: true, connectionLimit: 10 }),
  });

if (process.env.NODE_ENV !== "production") store.bmpcOisPrisma = prisma;
