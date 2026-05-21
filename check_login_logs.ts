import "dotenv/config";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "@prisma/client";

function parseDatabaseUrl(url: string) {
  const u = new URL(url);
  return {
    host: u.hostname,
    port: u.port ? Number(u.port) : 3306,
    user: u.username || "root",
    password: u.password || "",
    database: u.pathname.replace("/", ""),
  };
}

const dbUrl = process.env.DATABASE_URL!;
const config = parseDatabaseUrl(dbUrl);
const adapter = new PrismaMariaDb(config);
const prisma = new PrismaClient({ adapter });

async function main() {
  const logs = await prisma.auditLog.findMany({
    where: { actionType: "LOGIN" },
    include: { user: true }
  });
  console.log("Login logs:", logs);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
